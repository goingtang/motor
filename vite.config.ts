// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

/*
 * GitHub Pages 靜態版：`bun run build:pages`（PAGES_BASE 預設為 /，自訂網域 motor.letsfei.com）。
 * 所有頁面預先渲染成 HTML，另外輸出 SPA 外殼給 404.html，
 * 讓 /garage/<id> 這類只存在瀏覽器資料中的網址也能開啟。
 */
const pagesBase = process.env["PAGES_BASE"];

export default defineConfig(
  pagesBase
    ? {
        vite: { base: pagesBase },
        nitro: false,
        tanstackStart: {
          // 外殼用帶查詢字串的路徑產生，避免和首頁「/」撞名而漏掉首頁 index.html
          spa: { enabled: true, maskPath: "/?spa-shell" },
          prerender: { enabled: true, crawlLinks: true, failOnError: true },
        },
      }
    : {
        tanstackStart: {
          // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
          // nitro/vite builds from this
          server: { entry: "server" },
        },
      },
);
