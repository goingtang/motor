import { Link, createFileRoute } from "@tanstack/react-router";

import { DocPage } from "@/components/site-layout";
import { UPDATED } from "@/content/site";

export const Route = createFileRoute("/copyright")({
  head: () => ({
    meta: [
      { title: "著作權聲明｜機車保養提醒" },
      {
        name: "description",
        content: "本站文章、設計與程式的著作權說明，以及轉載、引用與分享的規範。",
      },
    ],
  }),
  component: CopyrightPage,
});

function CopyrightPage() {
  return (
    <DocPage title="著作權聲明" updated={UPDATED.copyright}>
      <h2>一、權利歸屬</h2>
      <p>本站下列內容，除另有標示外，著作權均屬本站所有，受中華民國著作權法保護：</p>
      <ul>
        <li>網站設計、版面、介面與視覺元素</li>
        <li>試算工具的程式與計算流程</li>
        <li>專欄文章、使用手冊與各說明頁面的文字</li>
        <li>本站製作的圖表與圖示組合</li>
      </ul>

      <h2>二、歡迎分享的方式</h2>
      <ul>
        <li>分享本站網址或文章連結到社群、通訊軟體。</li>
        <li>截圖自己的試算結果分享給朋友或機車行。</li>
        <li>在評論、報導或教學中合理引用少量文字，並清楚標示出處「機車保養提醒」與原文連結。</li>
      </ul>

      <h2>三、需事先取得書面同意的行為</h2>
      <ul>
        <li>全文或大段轉載本站文章。</li>
        <li>改寫、翻譯或重新編排本站內容後發表。</li>
        <li>將本站內容、程式或設計用於商業用途，例如放入付費課程、廣告或產品中。</li>
        <li>仿製本站的介面或功能。</li>
      </ul>

      <h2>四、第三方權利</h2>
      <p>
        本站提及的機車品牌、外部網站名稱與連結，其商標與著作權屬於各該權利人。本站使用的開放原始碼元件，依其各自的授權條款使用。
      </p>

      <h2>五、侵權處理</h2>
      <p>
        若你發現有人未經授權使用本站內容，或認為本站內容侵害你的權利，歡迎告知，本站將儘速確認並處理。其他使用規範請見
        <Link to="/terms">服務條款與著作權</Link>。
      </p>
    </DocPage>
  );
}
