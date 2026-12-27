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
  { id: "calendar", label: "加入手機行事曆" },
  { id: "costs", label: "養車成本試算" },
  { id: "backup", label: "備份與換手機" },
  { id: "install", label: "安裝到主畫面" },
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
        <li>
          <strong>修改資料</strong>
          ：車名旁的「編輯」可以改名稱與起算點；每筆保養紀錄的鉛筆圖示可以修改內容。
        </li>
        <li>
          <strong>保養間隔設定</strong>
          ：每台車可以各自設定每個項目的公里數與月數，例如依原廠車主手冊填寫。留空就使用通用參考值，也可以一鍵還原預設。在首頁試算時改過的間隔，存進車庫時會一起帶過去。
        </li>
      </ul>

      <h2 id="calendar">加入手機行事曆</h2>
      <p>
        試算結果與車輛頁都有「全部加入手機行事曆」按鈕，每張保養卡片也可以單獨加入。按下後會下載一個行事曆檔（.ics），打開它就能加入
        Google 行事曆或 iPhone 的行事曆，到期前 7 天與前一天會提醒你。
      </p>
      <ul>
        <li>
          <strong>提醒日期怎麼算</strong>
          ：如果你最近騎得多，工具會用「上次保養到現在的平均每天里程」推估何時會騎到下次保養里程，和月數到期日比較，取較早的一天。資料不足
          7 天時，使用月數到期日。
        </li>
        <li>
          <strong>更新提醒</strong>
          ：里程或保養紀錄有變動時，再加入一次即可。同一台車同一個項目會使用相同的識別碼，多數行事曆會更新原本的事件；若出現重複，刪掉舊的即可。
        </li>
      </ul>

      <h2 id="costs">養車成本試算</h2>
      <p>
        <Link to="/costs">養車成本</Link>
        頁可以估算每月與每公里的花費。燃油車填入每月里程、油耗與油價；電動車可選「依用電度數」或「電池／充電方案月費」。保險、稅費、保養與停車等費用可選填。
      </p>
      <ul>
        <li>
          <strong>算油耗</strong>
          ：連續兩次加滿油，記下兩次之間的里程與第二次的加油量，按「用加油紀錄算」即可算出每公升跑幾公里。
        </li>
        <li>
          <strong>帶入保養費</strong>：車庫裡有填金額的保養紀錄時，可以一鍵帶入每月平均保養費。
        </li>
        <li>所有金額都由你自己輸入，本站不提供油價、電價或保險費資料。</li>
      </ul>

      <h2 id="backup">備份與換手機</h2>
      <p>
        資料只存在目前裝置的瀏覽器。換手機或清除瀏覽器資料前，到<Link to="/garage">我的車庫</Link>
        頁底部按「下載備份」，會得到一個備份檔（檔名類似 motor-backup-20261227.json，JSON 格式）
        ，內容包含車庫、首頁試算與養車成本的輸入。到新裝置後按「從備份還原」並選擇這個檔案，確認後就會取代該裝置上的車庫資料。
      </p>
      <p>備份檔包含你的車輛與保養紀錄，請自行妥善保管，不要傳給不認識的人。</p>

      <h2 id="install">安裝到主畫面</h2>
      <p>把網站加到手機主畫面後，可以像 App 一樣從桌面開啟，沒有網路時也能打開看過的頁面。</p>
      <ul>
        <li>
          <strong>Android（Chrome）</strong>
          ：網站底部出現「安裝到手機主畫面」按鈕時直接按；或從瀏覽器選單選「安裝應用程式」或「加到主畫面」。
        </li>
        <li>
          <strong>iPhone（Safari）</strong>：按下方的分享按鈕，選「加入主畫面」。
        </li>
      </ul>
      <p>
        從主畫面開啟與從瀏覽器開啟使用同一份資料（iPhone
        某些版本可能分開儲存，如有需要可用備份還原）。
      </p>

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
      <p>
        資料不會自動同步。請在舊手機的我的車庫頁「下載備份」，再到新手機「從備份還原」，詳見
        <a href="#backup">備份與換手機</a>。
      </p>
      <h3>可以提醒我保養嗎？</h3>
      <p>
        可以。使用「加入手機行事曆」，由手機的行事曆在到期前提醒你，本站不需要你的 Email
        或手機號碼。詳見<a href="#calendar">加入手機行事曆</a>。
      </p>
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
