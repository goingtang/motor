import { describe, expect, it } from "vitest";

import {
  GENERIC_ITEMS,
  ScheduleInputError,
  computeItem,
  computeSchedule,
  type MaintenanceItem,
} from "./maintenance";

const oil: MaintenanceItem = {
  id: "engine-oil",
  name: "機油",
  intervalKm: 1000,
  intervalMonths: 3,
};

describe("computeItem", () => {
  it("里程先到：騎很多但時間還沒到", () => {
    const r = computeItem(oil, { km: 10000, date: "2026-12-01" }, 10900, "2026-12-15");
    expect(r.dueKm).toBe(11000);
    expect(r.kmLeft).toBe(100);
    expect(r.dueDate).toBe("2027-03-01");
    expect(r.triggeredBy).toBe("km");
    expect(r.status).toBe("soon");
  });

  it("時間先到：騎很少但已過了月數", () => {
    const r = computeItem(oil, { km: 10000, date: "2026-09-01" }, 10200, "2026-12-15");
    expect(r.triggeredBy).toBe("time");
    expect(r.daysLeft).toBeLessThan(0);
    expect(r.kmLeft).toBe(800);
    expect(r.status).toBe("overdue");
  });

  it("兩者都還早時為正常", () => {
    const r = computeItem(oil, { km: 10000, date: "2026-12-01" }, 10100, "2026-12-15");
    expect(r.status).toBe("ok");
    expect(r.progress).toBeLessThan(0.8);
  });

  it("剛好到達里程即視為到期", () => {
    const r = computeItem(oil, { km: 0, date: "2026-12-15" }, 1000, "2026-12-15");
    expect(r.kmLeft).toBe(0);
    expect(r.status).toBe("overdue");
  });

  it("月底日期加月數會落在下個月最後一天", () => {
    const r = computeItem(oil, { km: 0, date: "2026-11-30" }, 0, "2026-12-15");
    expect(r.dueDate).toBe("2027-02-28");
  });

  it("上次里程大於目前里程時拋出錯誤", () => {
    expect(() => computeItem(oil, { km: 500, date: "2026-12-01" }, 400, "2026-12-15")).toThrow(
      ScheduleInputError,
    );
  });

  it("上次更換日期晚於今天時拋出錯誤", () => {
    expect(() => computeItem(oil, { km: 0, date: "2026-12-20" }, 100, "2026-12-15")).toThrow(
      ScheduleInputError,
    );
  });

  it("日期格式錯誤時拋出錯誤", () => {
    expect(() => computeItem(oil, { km: 0, date: "abc" }, 100, "2026-12-15")).toThrow(
      ScheduleInputError,
    );
  });
});

describe("computeSchedule", () => {
  it("未個別填寫的項目使用共同的上次保養資料，並依急迫程度排序", () => {
    const results = computeSchedule(
      GENERIC_ITEMS.fuel,
      { "engine-oil": { km: 11800, date: "2026-12-01" } },
      { km: 6000, date: "2026-06-15" },
      12000,
      "2026-12-15",
    );
    expect(results).toHaveLength(6);
    const progresses = results.map((r) => r.progress);
    expect([...progresses].sort((a, b) => b - a)).toEqual(progresses);
    // 齒輪油：6000 + 3000 = 9000 km，已超過
    const gear = results.find((r) => r.item.id === "gear-oil")!;
    expect(gear.status).toBe("overdue");
    // 機油剛換過
    const engineOil = results.find((r) => r.item.id === "engine-oil")!;
    expect(engineOil.status).toBe("ok");
  });

  it("電動機車不含機油、空濾、火星塞", () => {
    const ids = GENERIC_ITEMS.electric.map((i) => i.id);
    expect(ids).not.toContain("engine-oil");
    expect(ids).not.toContain("air-filter");
    expect(ids).not.toContain("spark-plug");
  });
});
