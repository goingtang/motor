export const SITE_NAME = "機車保養提醒";

/** 各說明頁與資料的最後更新日期 */
export const UPDATED = {
  intervals: "2026-12-15",
  guide: "2026-12-15",
  privacy: "2026-12-15",
  terms: "2026-12-15",
  copyright: "2026-12-15",
  disclaimer: "2026-12-15",
  antiFraud: "2026-12-15",
  dataSources: "2026-12-15",
} as const;

export const FOOTER_LINKS = [
  { to: "/garage", label: "我的車庫" },
  { to: "/guide", label: "使用手冊" },
  { to: "/articles", label: "專欄" },
  { to: "/data-sources", label: "資料來源與更新時間" },
  { to: "/privacy", label: "隱私權政策" },
  { to: "/terms", label: "服務條款與著作權" },
  { to: "/copyright", label: "著作權聲明" },
  { to: "/disclaimer", label: "免責聲明" },
  { to: "/anti-fraud", label: "防詐騙聲明" },
] as const;

export function formatTwDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y} 年 ${m} 月 ${d} 日`;
}
