import { Link, createFileRoute } from "@tanstack/react-router";

import { DocPage } from "@/components/site-layout";
import { UPDATED } from "@/content/site";

export const Route = createFileRoute("/guide")({
  head: () => ({
    meta: [
      { title: "使用手冊｜機車保養提醒" },
      {
        name: "description",
        content: "三分鐘學會機車保養試算：輸入欄位說明、結果怎麼看、如何依車主手冊調整間隔。",
      },
      { property: "og:title", content: "使用手冊｜機車保養提醒" },
      { property: "og:description", content: "三分鐘學會機車保養試算。" },
    ],
  }),
  component: GuidePage,
});

const TOC = [
  { id: "about", label: "認識本工具" },
  { id: "quick-start", label: "三分鐘上手" },
  { id: "fields", label: "輸入欄位說明" },
  { id: "results", label: "結果怎麼看" },
  { id: "custom", label: "依車主手冊調整" },
  { id: "garage", label: "我的車庫" },
  { id: "storage", label: "資料儲存在哪裡" },
  { id: "faq", label: "常見問題" },
];

function GuidePage() {
  return (
    <DocPage title="使用手冊" updated={UPDATED.guide}>
      <nav aria-label="目錄" className="rounded-xl border border-border bg-card p-4">
        <p className="text-sm font-bold">目錄</p>
        <ol className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          {TOC.map((t) => (
            <li key={t.id}>
              <a href={`#${t.id}`}>{t.label}</a>
            </li>
          ))}
        </ol>
      </nav>

      <h2 id="about">認識本工具</h2>
      <p>
        機車保養提醒是一個免登入的保養試算工具。輸入目前里程與上次保養資料，就能算出機油、齒輪油、空氣濾清器、火星塞、傳動皮帶、煞車油等項目的下次保養時間。
      </p>
      <p>
        每個項目同時設有「里程」與「月數」兩個間隔，<strong>哪一個先到，就以哪一個為準</strong>
        。騎得多的人通常里程先到；騎得少的人，耗材也會隨時間老化，所以時間可能先到。
      </p>

      <h2 id="quick-start">三分鐘上手</h2>
      <ol>
        <li>在首頁選擇車種：燃油機車或電動機車。</li>
        <li>輸入儀表板顯示的目前里程。</li>
        <li>填寫上次保養的里程與日期。</li>
        <li>按「開始試算」，下方會列出各項目的狀態與下次保養時間。</li>
      </ol>
      <p>
        <Link to="/">前往保養試算</Link>
      </p>

      <h2 id="fields">輸入欄位說明</h2>
      <table>
        <thead>
          <tr>
            <th>欄位</th>
            <th>說明</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>車種</td>
            <td>
              燃油機車計算 6
              個項目；電動機車沒有機油、空濾、火星塞，只計算齒輪油、傳動皮帶、煞車油。
            </td>
          </tr>
          <tr>
            <td>目前里程</td>
            <td>儀表板上的總里程（公里），只需輸入數字。</td>
          </tr>
          <tr>
            <td>上次保養里程</td>
            <td>上次保養時的總里程。不可大於目前里程。</td>
          </tr>
          <tr>
            <td>上次保養日期</td>
            <td>上次保養的日期，不可晚於今天。</td>
          </tr>
        </tbody>
      </table>
      <p className="note">
        不確定上次保養是什麼時候？可先填新車領牌日期與 0
        公里，結果會偏保守，之後再依實際保養紀錄修正。
      </p>

      <h2 id="results">結果怎麼看</h2>
      <p>結果依急迫程度排序，最需要處理的項目排在最上面。每個項目會顯示：</p>
      <ul>
        <li>
          <strong>狀態</strong>
          ：「已到期」表示里程或時間至少一項已到；「快到了」表示週期已用掉八成以上；其餘為「正常」。
        </li>
        <li>
          <strong>進度條</strong>：這個保養週期已經用掉多少。里程與時間分別計算，取比例較高者。
        </li>
        <li>
          <strong>下次里程、下次日期</strong>
          ：兩個到期點都會列出，並顯示還剩多少公里、多少天，或已超過多少。
        </li>
        <li>
          <strong>提醒依據</strong>：說明目前是里程還是時間較接近到期。
        </li>
      </ul>

      <h2 id="custom">依車主手冊調整</h2>
      <p>
        工具預設使用本站整理的通用參考間隔，並非特定車款的原廠規範，數值可在
        <Link to="/data-sources">資料來源與更新時間</Link>
        查看。若你的車主手冊寫的不同，請展開首頁的「個別項目上次更換與間隔（選填）」：
      </p>
      <ul>
        <li>
          <strong>上次更換里程、日期</strong>
          ：例如機油上週剛換、齒輪油還沒換，可以分別填寫。空白則沿用上方的上次保養資料。
        </li>
        <li>
          <strong>每隔（公里）、每隔（月）</strong>：改成車主手冊上的間隔。空白則使用通用參考間隔。
        </li>
      </ul>

      <h2 id="garage">我的車庫</h2>
      <p>
        想長期追蹤保養，或家裡有好幾台車，可以使用<Link to="/garage">我的車庫</Link>：
      </p>
      <ul>
        <li>
          <strong>加入車輛</strong>
          ：在試算結果下方按「存進我的車庫」，或到我的車庫頁填寫車輛名稱、車種、目前里程與上次保養資料。
        </li>
        <li>
          <strong>更新里程</strong>：每次看到儀表板時輸入新的里程，下次保養時間會立即重算。
        </li>
        <li>
          <strong>新增保養紀錄</strong>
          ：記下日期、里程、做了哪些項目、金額與店家。勾選的項目會從這次紀錄重新起算；紀錄里程高於目前里程時，目前里程會自動更新。
        </li>
        <li>
          <strong>保養時間軸</strong>：上方列出接下來的保養，下方依時間列出所有紀錄與累計花費。
        </li>
      </ul>
      <p>車庫目前使用通用參考間隔，尚不支援個別車輛自訂間隔。</p>

      <h2 id="storage">資料儲存在哪裡</h2>
      <p>
        按下「開始試算」後，你輸入的內容會儲存在你自己的瀏覽器（localStorage），不會傳送到本站伺服器。下次在同一台裝置、同一個瀏覽器開啟時，內容會自動帶入。清除瀏覽器資料或使用無痕模式時，內容不會保留。詳見
        <Link to="/privacy">隱私權政策</Link>。
      </p>

      <h2 id="faq">常見問題</h2>
      <h3>需要註冊或登入嗎？</h3>
      <p>不需要，所有功能都可以直接使用。</p>
      <h3>為什麼和機車行師傅說的時間不一樣？</h3>
      <p>
        本工具使用通用參考間隔，實際週期會因車款、騎乘習慣、路況與使用的油品而不同。請以原廠車主手冊與專業技師的判斷為準，也可以把手冊上的間隔輸入工具中。
      </p>
      <h3>換了手機，資料還在嗎？</h3>
      <p>不會。試算資料與車庫資料都只存在原本裝置的瀏覽器中，換裝置後需要重新輸入。</p>
      <h3>可以寄到期提醒給我嗎？</h3>
      <p>到期提醒功能還在規劃中，目前請在保養後回到本站更新資料。</p>
      <h3>本站會幫我查罰單或驗車資訊嗎？</h3>
      <p>
        不會。罰單與驗車資訊請至交通部公路局
        <a href="https://www.mvdis.gov.tw/" target="_blank" rel="noopener noreferrer">
          監理服務網
        </a>
        查詢。本站不會要求你提供身分證字號或監理帳號，若遇到冒名情形請參考
        <Link to="/anti-fraud">防詐騙聲明</Link>。
      </p>
    </DocPage>
  );
}
