// 依建置出的靜態頁面產生 sitemap.xml（GitHub Pages 版）。
// 用法：node scripts/sitemap.mjs <輸出目錄>；網址前綴由 SITE_URL 決定。
import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = process.argv[2] ?? "dist/client";
const site = (process.env.SITE_URL ?? "https://motor.letsfei.com").replace(/\/+$/, "");

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const urls = walk(root)
  .filter((f) => f.endsWith(`${sep}index.html`) || f === join(root, "index.html"))
  .map((f) => {
    const dir = relative(root, f).split(sep).slice(0, -1).join("/");
    return `${site}/${dir ? `${dir}/` : ""}`;
  })
  .sort((a, b) => a.length - b.length || a.localeCompare(b));

const xml =
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n") +
  "\n</urlset>\n";

writeFileSync(join(root, "sitemap.xml"), xml);
console.log(`sitemap.xml：${urls.length} 個網址`);
