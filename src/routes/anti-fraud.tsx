import { createFileRoute } from "@tanstack/react-router";

import { DocPage } from "@/components/site-layout";
import { UPDATED } from "@/content/site";

export const Route = createFileRoute("/anti-fraud")({
  head: () => ({
    meta: [
      { title: "防詐騙聲明｜機車保養提醒" },
      {
        name: "description",
        content:
          "本站不會私訊推銷、不會要求匯款或索取證件。遇到冒名或可疑訊息，請撥 165 反詐騙諮詢專線。",
      },
    ],
  }),
  component: AntiFraudPage,
});

function AntiFraudPage() {
  return (
    <DocPage
      title="防詐騙聲明"
      updated={UPDATED.antiFraud}
      intro="近年常見假冒機關或業者名義的詐騙手法。為保護你的財產與個資，請留意本站的服務範圍。"
    >
      <h2>一、本站絕對不會做的事</h2>
      <ul>
        <li>不會透過電話、簡訊、LINE 或社群私訊主動聯絡你。</li>
        <li>不會要求你匯款、轉帳、購買點數或提供信用卡資料。</li>
        <li>不會索取身分證字號、車牌號碼、監理服務網帳號密碼或任何證件照片。</li>
        <li>不會代查、代繳罰單，也不會代辦驗車或保險。</li>
        <li>不會要求你下載任何 App 或安裝遠端控制軟體。</li>
        <li>不會推銷保養套餐、零件或與特定機車行合作收費。</li>
      </ul>
      <p>本站所有功能皆免費，且不需要註冊或登入。</p>

      <h2>二、常見的詐騙手法</h2>
      <ul>
        <li>
          <strong>假罰單、假繳費簡訊</strong>
          ：以「交通罰單逾期」「驗車逾期」等名義傳送附有連結的簡訊，誘導你輸入個資或信用卡資料。
        </li>
        <li>
          <strong>冒用網站名義</strong>
          ：盜用本站名稱或畫面，聲稱提供付費保養提醒、會員服務或優惠方案。
        </li>
        <li>
          <strong>假優惠、假抽獎</strong>：以免費保養、送機油等名義，要求先付運費或提供個資。
        </li>
      </ul>

      <h2>三、如何查詢罰單與驗車資訊</h2>
      <p>
        請自行在瀏覽器輸入網址，前往交通部公路局
        <a href="https://www.mvdis.gov.tw/" target="_blank" rel="noopener noreferrer">
          監理服務網
        </a>
        查詢，不要點擊來路不明簡訊中的連結。
      </p>

      <h2>四、遇到可疑情況怎麼辦</h2>
      <ol>
        <li>先停止操作，不要匯款、不要提供個資或驗證碼。</li>
        <li>
          撥打 <strong>165 反詐騙諮詢專線</strong>，或至
          <a href="https://165.npa.gov.tw/" target="_blank" rel="noopener noreferrer">
            165 全民防騙網
          </a>
          查詢與通報。
        </li>
        <li>若已匯款或提供金融資料，請立即報警並聯絡你的銀行。</li>
        <li>發現冒用本站名義的帳號或廣告，請使用該平台的檢舉功能。</li>
      </ol>
    </DocPage>
  );
}
