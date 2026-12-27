import { Link, createFileRoute } from "@tanstack/react-router";

import { DocPage } from "@/components/site-layout";
import { ARTICLES } from "@/content/articles";
import { UPDATED, formatTwDate } from "@/content/site";
import { GENERIC_ITEMS, SOON_THRESHOLD } from "@/lib/maintenance";

export const Route = createFileRoute("/data-sources")({
  head: () => ({
    meta: [
      { title: "資料來源與更新時間｜機車保養提醒" },
      { name: "description", content: "本站保養間隔的來源、計算方式與各頁面的更新時間。" },
    ],
  }),
  component: DataSourcesPage,
});

const nf = new Intl.NumberFormat("zh-TW");

const PAGES = [
  { label: "使用手冊", to: "/guide", date: UPDATED.guide },
  { label: "養車成本", to: "/costs", date: UPDATED.costs },
  { label: "隱私權政策", to: "/privacy", date: UPDATED.privacy },
  { label: "服務條款與著作權", to: "/terms", date: UPDATED.terms },
  { label: "著作權聲明", to: "/copyright", date: UPDATED.copyright },
  { label: "免責聲明", to: "/disclaimer", date: UPDATED.disclaimer },
  { label: "防詐騙聲明", to: "/anti-fraud", date: UPDATED.antiFraud },
] as const;

function DataSourcesPage() {
  const latestArticle = [...ARTICLES].sort((a, b) => b.date.localeCompare(a.date))[0];

  return (
    <DocPage title="資料來源與更新時間" updated={UPDATED.dataSources}>
      <h2>一、資料總覽</h2>
      <table>
        <thead>
          <tr>
            <th>資料</th>
            <th>來源</th>
            <th>更新時間</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>保養參考間隔</td>
            <td>本站整理之通用參考值（非原廠規範）</td>
            <td>{formatTwDate(UPDATED.intervals)}</td>
          </tr>
          <tr>
            <td>今天日期</td>
            <td>你的裝置時間</td>
            <td>每次試算時讀取</td>
          </tr>
          <tr>
            <td>里程與保養紀錄</td>
            <td>你自行輸入，存在你的瀏覽器</td>
            <td>你按下「開始試算」時</td>
          </tr>
          <tr>
            <td>我的車庫（車輛、保養紀錄）</td>
            <td>你自行輸入，存在你的瀏覽器</td>
            <td>你新增或修改時立即儲存</td>
          </tr>
          <tr>
            <td>自訂保養間隔</td>
            <td>你自行輸入（建議依原廠車主手冊）</td>
            <td>你按下「儲存間隔」時</td>
          </tr>
          <tr>
            <td>油價、電價、保險費、稅費等金額</td>
            <td>你自行輸入；本站不提供價格資料</td>
            <td>你輸入時立即計算</td>
          </tr>
          {latestArticle && (
            <tr>
              <td>專欄文章</td>
              <td>本站撰寫</td>
              <td>最新一篇：{formatTwDate(latestArticle.date)}</td>
            </tr>
          )}
        </tbody>
      </table>
      <p>本站目前不串接外部即時資料，試算全部在你的瀏覽器中完成。</p>

      <h2>二、保養參考間隔</h2>
      <p className="note">
        下列數值為本站整理的通用參考值，用於使用者未提供車款資料時的預設試算，並非任何品牌或車款的原廠規範。請以你的原廠車主手冊為準，並可在首頁「個別項目」中改成手冊上的數字。
      </p>
      <h3>燃油機車</h3>
      <IntervalTable type="fuel" />
      <h3>電動機車</h3>
      <IntervalTable type="electric" />
      <p className="text-sm text-muted-foreground">最後檢視：{formatTwDate(UPDATED.intervals)}</p>

      <h2>三、計算方式</h2>
      <ul>
        <li>下次保養里程 = 上次更換里程 + 間隔公里數。</li>
        <li>
          下次保養日期 = 上次更換日期 + 間隔月數；若當月沒有同一天（例如 11/30 加 3
          個月），取該月最後一天。
        </li>
        <li>里程與時間分別計算「週期已使用比例」，取比例較高者作為提醒依據，即「先到者為準」。</li>
        <li>
          比例達 100% 為「已到期」，達 {Math.round(SOON_THRESHOLD * 100)}%
          為「快到了」，其餘為「正常」。
        </li>
        <li>
          行事曆提醒日期：以「上次更換到今天的平均每日里程」推估騎到下次保養里程的日期，與下次保養日期取較早者；距上次更換未滿
          7 天或期間沒有騎乘時，直接使用下次保養日期；已到期的項目提醒設在今天。
        </li>
        <li>
          養車成本：油錢 = 每月里程 ÷ 油耗 × 油價；電費 = 每月里程 ÷ 每度電可跑里程 ×
          電價；保險與稅費的年繳金額 ÷ 12。
        </li>
        <li>
          車庫帶入的每月保養費 = 有填金額的保養紀錄總和 ÷
          最早一筆紀錄到今天的月數（不足一個月以一個月計）。
        </li>
      </ul>

      <h2>四、外部參考連結</h2>
      <ul>
        <li>
          交通部公路局
          <a href="https://www.mvdis.gov.tw/" target="_blank" rel="noopener noreferrer">
            監理服務網
          </a>
          ：罰單、驗車等監理資訊的官方查詢管道。
        </li>
        <li>
          <a href="https://165.npa.gov.tw/" target="_blank" rel="noopener noreferrer">
            165 全民防騙網
          </a>
          ：詐騙查詢與通報。
        </li>
      </ul>

      <h2>五、各頁更新時間</h2>
      <table>
        <thead>
          <tr>
            <th>頁面</th>
            <th>最後更新</th>
          </tr>
        </thead>
        <tbody>
          {PAGES.map((p) => (
            <tr key={p.to}>
              <td>
                <Link to={p.to}>{p.label}</Link>
              </td>
              <td>{formatTwDate(p.date)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </DocPage>
  );
}

function IntervalTable({ type }: { type: "fuel" | "electric" }) {
  return (
    <table>
      <thead>
        <tr>
          <th>項目</th>
          <th>每隔公里數</th>
          <th>每隔月數</th>
        </tr>
      </thead>
      <tbody>
        {GENERIC_ITEMS[type].map((item) => (
          <tr key={item.id}>
            <td>{item.name}</td>
            <td>{nf.format(item.intervalKm)} km</td>
            <td>{item.intervalMonths} 個月</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
