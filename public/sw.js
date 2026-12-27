/*
 * 離線支援：讓「加到主畫面」後沒有網路也能打開網站。
 * 頁面：先連網，失敗時用快取；/garage/<車輛> 等沒有對應檔案的網址改用 404.html 外殼。
 * 靜態資源（檔名帶雜湊）與字型：先用快取。
 * 車庫資料存在 localStorage，不經過這裡。
 */
const VERSION = "v1";
const PAGES = `pages-${VERSION}`;
const ASSETS = `assets-${VERSION}`;
const scope = new URL(self.registration.scope);
const PRECACHE = [
  "./",
  "./404.html",
  "./garage/",
  "./costs/",
  "./manifest.webmanifest",
  "./icon-192.png",
];
const MAX_ASSETS = 80;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((c) => c.addAll(PRECACHE.map((p) => new URL(p, scope).href)))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== PAGES && k !== ASSETS).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - max))) await cache.delete(k);
}

async function networkFirstPage(request) {
  const cache = await caches.open(PAGES);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put(request, res.clone());
    return res;
  } catch {
    const hit =
      (await cache.match(request, { ignoreSearch: true })) ||
      (await cache.match(new URL("./404.html", scope).href));
    return hit || Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok || res.type === "opaque") {
    await cache.put(request, res.clone());
    trim(ASSETS, MAX_ASSETS);
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (request.mode === "navigate" && url.origin === scope.origin) {
    event.respondWith(networkFirstPage(request));
    return;
  }
  const isAsset =
    url.origin === scope.origin && url.pathname.startsWith(`${scope.pathname}assets/`);
  const isFont = url.hostname === "fonts.gstatic.com" || url.hostname === "fonts.googleapis.com";
  if (isAsset || isFont) {
    event.respondWith(cacheFirst(request));
  }
});
