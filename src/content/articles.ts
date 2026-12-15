export interface Article {
  slug: string;
  title: string;
  description: string;
  /** YYYY-MM-DD */
  date: string;
  category: string;
  /**
   * 簡易 Markdown：`## ` 小標、`1. ` 有序清單、`- ` 無序清單、`---` 分隔線，
   * 其餘以空行分段。分隔線之後的段落以註記樣式呈現。
   */
  body: string;
}

export const ARTICLES: Article[] = [
  {
    slug: "motorcycle-maintenance-calculator",
    title: "機車多久該保養？一個免登入的「里程＋時間」保養試算工具",
    description:
      "機油、齒輪油、空濾各有週期，靠記憶容易漏。輸入目前里程與上次保養，就能看到每個項目的下次保養時間。",
    date: "2026-12-15",
    category: "工具介紹",
    body: `你還記得上次換機油是什麼時候嗎？多數騎士的答案大概是「好像上個月……還是上上個月？」機車保養不難，難的是記得。機油、齒輪油、空濾、火星塞、皮帶、煞車油各有各的週期，光靠腦袋記，很容易漏掉一兩項。

為了解決這個小麻煩，我們做了一個機車保養試算工具：輸入目前里程與上次保養資料，就能一次看到各項目的下次保養時間。

## 保養不只看里程，也要看時間

很多人以為保養只看公里數，其實時間同樣重要。機油這類耗材就算騎得少，放久了也會老化，就像牛奶即使沒開封，過了期限也不能放心喝。

所以每個項目都有兩條線：里程與月數，哪條先到就該保養。工具會把兩條線都換算成「這個週期已經用掉幾成」，以比例較高者作為提醒依據。天天通勤的人通常里程先到，假日才騎的人多半是時間先到。

## 三步驟完成試算

1. 選擇車種。電動機車沒有機油、空濾與火星塞，項目會自動調整。
2. 輸入儀表板上的目前里程。
3. 填寫上次保養的里程與日期；不確定的話，可先填新車領牌日期與 0 公里。

按下「開始試算」，結果會依急迫程度排序，標示「已到期」「快到了」「正常」，並列出下次保養的里程、日期，以及還剩多少公里與天數。

## 依你的車主手冊調整

工具預設使用一組本站整理的通用參考間隔，例如機油以每 1,000 公里或 3 個月為參考，並非特定車款的原廠規範。

如果車主手冊寫的不同，可以展開「個別項目上次更換與間隔」，改成手冊上的數字；也能分別填寫各項目實際的更換紀錄，讓試算更貼近你的車況。

## 資料只存在你的手機

工具不需要註冊或登入，輸入的資料只存在你自己的瀏覽器，不會上傳到本站伺服器。下次打開時內容還在，直接更新里程即可。

## 什麼時候用得上？

- 在加油站等加油時，順手看一眼里程。
- 進機車行之前，先知道哪些項目真的到期，跟師傅討論更有底。
- 長途騎乘出發前，確認是否該先保養。

準時保養不只延長機車壽命，也是照顧自己的行車安全。下次加油時，不妨花三十秒試算看看。

---

本文所述試算結果僅供參考，實際保養項目與週期請以原廠車主手冊及專業技師判斷為準。`,
  },
];

export function getArticle(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}

export type Block =
  | { type: "h2"; text: string }
  | { type: "p"; text: string; note?: boolean }
  | { type: "ol" | "ul"; items: string[] }
  | { type: "hr" };

export function parseBody(body: string): Block[] {
  const blocks: Block[] = [];
  let afterRule = false;
  for (const chunk of body.split(/\n\s*\n/)) {
    const text = chunk.trim();
    if (!text) continue;
    if (text === "---") {
      blocks.push({ type: "hr" });
      afterRule = true;
    } else if (text.startsWith("## ")) {
      blocks.push({ type: "h2", text: text.slice(3).trim() });
    } else if (/^\d+\. /.test(text)) {
      blocks.push({ type: "ol", items: text.split("\n").map((l) => l.replace(/^\d+\. /, "")) });
    } else if (text.startsWith("- ")) {
      blocks.push({ type: "ul", items: text.split("\n").map((l) => l.replace(/^- /, "")) });
    } else {
      blocks.push({ type: "p", text, note: afterRule });
    }
  }
  return blocks;
}
