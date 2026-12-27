import { addDays, parseISO } from "date-fns";

import { estimateDueDate, type ScheduleResult } from "./maintenance";

/*
 * 產生 iCalendar（.ics）檔，讓使用者把保養提醒加進手機行事曆。
 * 依 RFC 5545：CRLF 換行、每行最多 75 位元組（UTF-8）折行、特殊字元跳脫。
 */

export interface CalendarEvent {
  uid: string;
  /** 整天事件的日期，YYYY-MM-DD */
  date: string;
  summary: string;
  description: string;
}

const PRODID = "-//機車保養提醒//Maintenance Reminder//ZH-TW";

/** 提醒時間：提前 7 天，以及前一天早上 9 點（整天事件從當天 00:00 起算） */
const ALARMS = [
  { trigger: "-P7D", text: "一週後" },
  { trigger: "-PT15H", text: "明天" },
];

export function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

const encoder = new TextEncoder();

/** 以 UTF-8 位元組計算折行，不切斷中文字 */
export function foldLine(line: string): string {
  const parts: string[] = [];
  let current = "";
  let bytes = 0;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    // 第一行上限 75 位元組；續行開頭有一個空白，所以內容上限 74
    const limit = parts.length === 0 ? 75 : 74;
    if (bytes + size > limit) {
      parts.push(current);
      current = "";
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

function compactDate(iso: string): string {
  return iso.replace(/-/g, "");
}

function stamp(now: Date): string {
  return now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

export function buildIcs(events: CalendarEvent[], calendarName: string, now: Date): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${PRODID}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(calendarName)}`,
  ];
  for (const e of events) {
    const end = addDays(parseISO(e.date), 1);
    const endIso = `${end.getFullYear()}${String(end.getMonth() + 1).padStart(2, "0")}${String(end.getDate()).padStart(2, "0")}`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART;VALUE=DATE:${compactDate(e.date)}`,
      `DTEND;VALUE=DATE:${endIso}`,
      `SUMMARY:${escapeText(e.summary)}`,
      `DESCRIPTION:${escapeText(e.description)}`,
      "TRANSP:TRANSPARENT",
    );
    for (const a of ALARMS) {
      lines.push(
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `TRIGGER:${a.trigger}`,
        `DESCRIPTION:${escapeText(`${a.text}：${e.summary}`)}`,
        "END:VALARM",
      );
    }
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

const nf = new Intl.NumberFormat("zh-TW");

/** 把一筆試算結果轉成行事曆事件 */
export function scheduleToEvent(
  r: ScheduleResult,
  today: string,
  opts: { vehicleName: string; uidPrefix: string },
): CalendarEvent {
  const est = estimateDueDate(r, today);
  const basisText =
    est.basis === "overdue"
      ? "已到期，建議儘快保養。"
      : est.basis === "km"
        ? `依過去平均每天約 ${nf.format(Math.round(est.kmPerDay ?? 0))} km 推估，會先騎到到期里程。`
        : "依保養月數到期。";
  return {
    uid: `${opts.uidPrefix}-${r.item.id}@motor-maintenance`,
    date: est.date,
    summary: `機車保養：${opts.vehicleName} ${r.item.name}`,
    description: [
      `項目：${r.item.name}`,
      `下次里程：${nf.format(r.dueKm)} km（或 ${r.dueDate.replace(/-/g, "/")}，先到者為準）`,
      `間隔：每 ${nf.format(r.item.intervalKm)} km 或 ${r.item.intervalMonths} 個月`,
      basisText,
      "試算結果僅供參考，請以原廠車主手冊與技師判斷為準。",
    ].join("\n"),
  };
}

/** 在瀏覽器下載文字檔 */
export function downloadText(filename: string, text: string, mime: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadIcs(filename: string, events: CalendarEvent[], calendarName: string) {
  downloadText(filename, buildIcs(events, calendarName, new Date()), "text/calendar;charset=utf-8");
}
