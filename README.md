# 機車保養提醒

輸入目前里程與上次保養，依「里程或月數，先到者為準」算出機油、齒輪油、空濾、火星塞、皮帶、煞車油的下次保養時間；「我的車庫」可管理多台車的保養紀錄。所有資料只存在使用者的瀏覽器。

網站：https://goingtang.github.io/motor/

## 開發

```sh
bun install
bun run dev      # 本機開發
bun run test     # 單元測試
```

## 部署（GitHub Pages）

推送到 `main` 後，GitHub Actions（`.github/workflows/deploy-pages.yml`）會執行測試、把所有頁面預先渲染成靜態 HTML，並發布到 GitHub Pages。

本機產生同樣的靜態檔：

```sh
bun run build:pages   # 輸出到 dist/client，預設子路徑 /motor/
```

`/garage/<車輛 id>` 這類網址沒有對應的 HTML 檔，由 `404.html`（SPA 外殼）在瀏覽器端載入。

## 技術

TanStack Start、React、TypeScript、Tailwind CSS
