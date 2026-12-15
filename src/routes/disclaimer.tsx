import { Link, createFileRoute } from "@tanstack/react-router";

import { DocPage } from "@/components/site-layout";
import { UPDATED } from "@/content/site";

export const Route = createFileRoute("/disclaimer")({
  head: () => ({
    meta: [
      { title: "免責聲明｜機車保養提醒" },
      {
        name: "description",
        content: "本站保養試算結果僅供參考，實際保養請以原廠車主手冊與專業技師判斷為準。",
      },
    ],
  }),
  component: DisclaimerPage,
});

function DisclaimerPage() {
  return (
    <DocPage title="免責聲明" updated={UPDATED.disclaimer}>
      <p className="note">
        本站提供的保養試算與文章內容僅供參考，不構成維修、保養或行車安全的專業建議。實際保養項目與週期，請以原廠車主手冊及專業技師的判斷為準。
      </p>

      <h2>一、保養間隔</h2>
      <p>
        本站預設的保養間隔為本站整理的通用參考值，並非特定品牌或車款的原廠規範。不同車款、引擎設計、油品規格、騎乘習慣與使用環境（例如經常短程騎乘、山路、載重、雨天）都可能讓實際需要的保養週期變短或變長。各項預設值請見
        <Link to="/data-sources">資料來源與更新時間</Link>。
      </p>

      <h2>二、試算結果</h2>
      <ul>
        <li>試算結果依你輸入的資料計算，輸入錯誤會導致結果不正確。</li>
        <li>日期計算以你裝置上的日期為準，若裝置時間設定錯誤，剩餘天數也會不正確。</li>
        <li>
          「正常」狀態不代表車況良好。若出現異音、煞車變軟、漏油、起步抖動等異常，無論試算結果為何，都應儘速請專業技師檢查。
        </li>
      </ul>

      <h2>三、外部連結</h2>
      <p>
        本站連結的外部網站（例如監理服務網）由各該機關或單位維護，其內容正確性與服務狀態不在本站控制範圍內。
      </p>

      <h2>四、責任限制</h2>
      <p>
        你依本站內容所做的任何保養、維修或騎乘決定，應自行判斷並承擔風險。因使用或無法使用本站所生的車輛損壞、事故或其他損失，本站不負賠償責任。
      </p>
    </DocPage>
  );
}
