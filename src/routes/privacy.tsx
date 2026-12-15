import { Link, createFileRoute } from "@tanstack/react-router";

import { DocPage } from "@/components/site-layout";
import { UPDATED } from "@/content/site";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "隱私權政策｜機車保養提醒" },
      {
        name: "description",
        content:
          "本站不需註冊、不收集個人資料，試算內容只存在你的瀏覽器。說明資料儲存方式與第三方服務。",
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <DocPage
      title="隱私權政策"
      updated={UPDATED.privacy}
      intro="本站重視你的隱私。以下說明本站處理資料的方式。簡單來說：本站不需要註冊，不收集你的姓名、電話、Email 或身分證字號，試算資料只存在你自己的瀏覽器。"
    >
      <h2>一、本站收集的資料</h2>
      <p>本站目前沒有會員系統，也沒有任何表單會把資料傳送到本站伺服器。本站不收集：</p>
      <ul>
        <li>姓名、電話、Email、地址等聯絡資料</li>
        <li>身分證字號、車牌號碼、監理服務網帳號密碼</li>
        <li>付款或金融資料</li>
      </ul>

      <h2>二、儲存在你瀏覽器中的資料</h2>
      <p>
        為了讓你下次開啟時不必重新輸入，按下「開始試算」後，以下內容會存放在你瀏覽器的
        localStorage（項目名稱為 <code>motor-calc-v1</code>）：
      </p>
      <ul>
        <li>車種（燃油或電動）</li>
        <li>目前里程、上次保養里程與日期</li>
        <li>你在「個別項目」中填寫的更換紀錄與自訂間隔</li>
      </ul>
      <p>
        使用「我的車庫」時，以下內容另外存放在 localStorage（項目名稱為 <code>motor-garage-v1</code>
        ）：
      </p>
      <ul>
        <li>你為車輛取的名稱、車種、目前里程與起算點</li>
        <li>保養紀錄的日期、里程、項目、金額、店家與備註</li>
      </ul>
      <p>請避免在車輛名稱、店家或備註中填寫身分證字號、電話等個人資料。</p>
      <p>
        這些資料只存在你的裝置上，本站無法讀取。你可以隨時透過瀏覽器的「清除網站資料」功能刪除。本站不使用
        Cookie 追蹤你的瀏覽行為。
      </p>

      <h2>三、第三方服務</h2>
      <ul>
        <li>
          <strong>網站主機</strong>
          ：本站架設於第三方主機服務。主機業者可能依其政策，為維運與資安目的記錄基本連線紀錄（例如
          IP 位址、瀏覽器類型、存取時間）。
        </li>
        <li>
          <strong>Google Fonts</strong>：本站字型由 Google Fonts 提供，載入字型時你的瀏覽器會連線至
          Google 的伺服器，Google 依其隱私權政策處理相關連線資訊。
        </li>
        <li>
          <strong>外部連結</strong>
          ：本站連結到交通部公路局監理服務網等外部網站。點擊後即離開本站，該網站的資料處理方式依其自身政策。
        </li>
      </ul>
      <p>本站程式未加入廣告投放或第三方追蹤分析工具。</p>

      <h2>四、資料的使用目的</h2>
      <p>
        存放在你瀏覽器中的資料，只用於在你的裝置上計算保養時間與自動帶入上次輸入的內容，不會出售、出租或用於行銷。
      </p>

      <h2>五、未成年人</h2>
      <p>本站不會刻意收集任何人的個人資料，包括未成年人。</p>

      <h2>六、政策修訂</h2>
      <p>
        若本站日後新增會員、到期提醒等需要個人資料的功能，會在功能上線前更新本政策，說明收集的項目、目的與保存期間，並更新本頁的最後更新日期。相關使用規範另見
        <Link to="/terms">服務條款與著作權</Link>。
      </p>
    </DocPage>
  );
}
