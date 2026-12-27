import { describe, expect, it } from "vitest";

import { buildIcs, escapeText, foldLine, scheduleToEvent } from "./ics";
import { computeItem, estimateDueDate, type MaintenanceItem } from "./maintenance";

const oil: MaintenanceItem = {
  id: "engine-oil",
  name: "機油",
  intervalKm: 1000,
  intervalMonths: 3,
};
const NOW = new Date("2026-12-27T08:30:00Z");

describe("escapeText / foldLine", () => {
  it("跳脫反斜線、分號、逗號與換行", () => {
    expect(escapeText("a\\b;c,d\ne")).toBe("a\\\\b\\;c\\,d\\ne");
  });

  it("超過 75 位元組時折行，且不切斷中文字", () => {
    const line = "SUMMARY:" + "機".repeat(40);
    const folded = foldLine(line);
    const parts = folded.split("\r\n");
    expect(parts.length).toBeGreaterThan(1);
    for (const [i, p] of parts.entries()) {
      const bytes = new TextEncoder().encode(p).length;
      expect(bytes).toBeLessThanOrEqual(75);
      if (i > 0) expect(p.startsWith(" ")).toBe(true);
    }
    expect(parts.map((p, i) => (i === 0 ? p : p.slice(1))).join("")).toBe(line);
  });

  it("短行不折", () => {
    expect(foldLine("VERSION:2.0")).toBe("VERSION:2.0");
  });
});

describe("buildIcs", () => {
  const ics = buildIcs(
    [
      {
        uid: "u1@x",
        date: "2027-03-01",
        summary: "機車保養：通勤車 機油",
        description: "第一行\n第二行",
      },
    ],
    "機車保養提醒",
    NOW,
  );

  it("使用 CRLF 並包含必要欄位", () => {
    expect(ics.endsWith("\r\n")).toBe(true);
    expect(ics.split("\r\n")).toEqual(
      expect.arrayContaining([
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "BEGIN:VEVENT",
        "UID:u1@x",
        "DTSTAMP:20261227T083000Z",
        "DTSTART;VALUE=DATE:20270301",
        "DTEND;VALUE=DATE:20270302",
        "END:VEVENT",
        "END:VCALENDAR",
      ]),
    );
    expect(ics).not.toMatch(/[^\r]\n/);
  });

  it("每個事件有提前 7 天與前一天的提醒", () => {
    expect(ics).toContain("TRIGGER:-P7D");
    expect(ics).toContain("TRIGGER:-PT15H");
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(2);
  });

  it("說明中的換行被跳脫", () => {
    expect(ics).toContain("DESCRIPTION:第一行\\n第二行");
  });

  it("跨年的結束日正確", () => {
    const x = buildIcs(
      [{ uid: "u", date: "2026-12-31", summary: "s", description: "d" }],
      "c",
      NOW,
    );
    expect(x).toContain("DTEND;VALUE=DATE:20270101");
  });
});

describe("estimateDueDate", () => {
  it("騎很多時，依平均里程推估比月數更早到期", () => {
    // 15 天騎 600 km → 每天 40 km，還剩 400 km → 10 天後
    const r = computeItem(oil, { km: 10000, date: "2026-12-12" }, 10600, "2026-12-27");
    const est = estimateDueDate(r, "2026-12-27");
    expect(est.basis).toBe("km");
    expect(est.date).toBe("2027-01-06");
    expect(est.kmPerDay).toBe(40);
  });

  it("騎很少時用月數到期日", () => {
    const r = computeItem(oil, { km: 10000, date: "2026-12-01" }, 10050, "2026-12-27");
    expect(estimateDueDate(r, "2026-12-27")).toEqual({ date: "2027-03-01", basis: "time" });
  });

  it("資料未滿 7 天時不推估", () => {
    const r = computeItem(oil, { km: 10000, date: "2026-12-24" }, 10500, "2026-12-27");
    expect(estimateDueDate(r, "2026-12-27").basis).toBe("time");
  });

  it("已到期時提醒設在今天", () => {
    const r = computeItem(oil, { km: 10000, date: "2026-08-01" }, 10200, "2026-12-27");
    expect(estimateDueDate(r, "2026-12-27")).toEqual({ date: "2026-12-27", basis: "overdue" });
  });
});

describe("scheduleToEvent", () => {
  it("事件標題含車名與項目，UID 穩定", () => {
    const r = computeItem(oil, { km: 10000, date: "2026-12-01" }, 10050, "2026-12-27");
    const e = scheduleToEvent(r, "2026-12-27", { vehicleName: "通勤車", uidPrefix: "v1" });
    expect(e.summary).toBe("機車保養：通勤車 機油");
    expect(e.uid).toBe("v1-engine-oil@motor-maintenance");
    expect(e.description).toContain("11,000 km");
  });
});
