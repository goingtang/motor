import { describe, expect, it } from "vitest";

import {
  EMPTY_GARAGE,
  GarageInputError,
  addRecord,
  addVehicle,
  lastServicesFromRecords,
  makeBackup,
  parseBackup,
  parseGarage,
  setIntervals,
  updateRecord,
  updateVehicle,
  recordsOf,
  removeRecord,
  removeVehicle,
  totalCost,
  updateMileage,
  vehicleSchedule,
  type GarageData,
  type NewRecord,
} from "./garage";

const TODAY = "2026-12-15";

function withVehicle(): GarageData {
  return addVehicle(
    EMPTY_GARAGE,
    { name: "通勤車", vehicleType: "fuel", currentKm: 12000, baseKm: 6000, baseDate: "2026-06-15" },
    "v1",
    TODAY,
  );
}

const oilChange: NewRecord = {
  date: "2026-12-01",
  km: 11800,
  items: ["engine-oil"],
  cost: 350,
  shop: "巷口機車行",
  note: "",
};

describe("車輛", () => {
  it("新增車輛並去除名稱前後空白", () => {
    const g = withVehicle();
    expect(g.vehicles).toHaveLength(1);
    expect(g.vehicles[0]!).toMatchObject({ id: "v1", name: "通勤車", kmUpdatedAt: TODAY });
  });

  it("名稱空白、上次保養里程大於目前里程、日期在未來時拒絕", () => {
    const base = { vehicleType: "fuel" as const, currentKm: 100, baseKm: 0, baseDate: TODAY };
    expect(() => addVehicle(EMPTY_GARAGE, { ...base, name: " " }, "x", TODAY)).toThrow(
      GarageInputError,
    );
    expect(() => addVehicle(EMPTY_GARAGE, { ...base, name: "a", baseKm: 200 }, "x", TODAY)).toThrow(
      GarageInputError,
    );
    expect(() =>
      addVehicle(EMPTY_GARAGE, { ...base, name: "a", baseDate: "2027-01-01" }, "x", TODAY),
    ).toThrow(GarageInputError);
  });

  it("更新里程不可低於已記錄的里程", () => {
    const g = addRecord(withVehicle(), "v1", oilChange, "r1", TODAY);
    expect(() => updateMileage(g, "v1", 11000, TODAY)).toThrow(GarageInputError);
    const g2 = updateMileage(g, "v1", 12500, TODAY);
    expect(g2.vehicles[0]!.currentKm).toBe(12500);
  });

  it("刪除車輛時一併刪除它的保養紀錄", () => {
    const g = addRecord(withVehicle(), "v1", oilChange, "r1", TODAY);
    const g2 = removeVehicle(g, "v1");
    expect(g2.vehicles).toHaveLength(0);
    expect(g2.records).toHaveLength(0);
  });
});

describe("保養紀錄", () => {
  it("紀錄里程高於目前里程時，自動更新目前里程", () => {
    const g = addRecord(withVehicle(), "v1", { ...oilChange, km: 12300, date: TODAY }, "r1", TODAY);
    expect(g.vehicles[0]!.currentKm).toBe(12300);
  });

  it("沒有勾項目也沒有備註時拒絕", () => {
    expect(() =>
      addRecord(withVehicle(), "v1", { ...oilChange, items: [], note: "  " }, "r1", TODAY),
    ).toThrow(GarageInputError);
  });

  it("電動車紀錄會濾掉不適用的項目", () => {
    const g = addVehicle(
      EMPTY_GARAGE,
      { name: "電車", vehicleType: "electric", currentKm: 100, baseKm: 0, baseDate: TODAY },
      "e1",
      TODAY,
    );
    const g2 = addRecord(
      g,
      "e1",
      { ...oilChange, km: 100, date: TODAY, items: ["engine-oil", "gear-oil"] },
      "r1",
      TODAY,
    );
    expect(g2.records[0]!.items).toEqual(["gear-oil"]);
  });

  it("依日期新到舊排序，並可刪除與加總金額", () => {
    let g = addRecord(withVehicle(), "v1", oilChange, "r1", TODAY);
    g = addRecord(g, "v1", { ...oilChange, date: "2026-09-01", km: 9000, cost: 1200 }, "r2", TODAY);
    expect(recordsOf(g, "v1").map((r) => r.id)).toEqual(["r1", "r2"]);
    expect(totalCost(recordsOf(g, "v1"))).toBe(1550);
    expect(recordsOf(removeRecord(g, "r1"), "v1").map((r) => r.id)).toEqual(["r2"]);
  });
});

describe("保養時程", () => {
  it("每個項目取最近一次紀錄", () => {
    const last = lastServicesFromRecords([
      { ...oilChange, id: "a", vehicleId: "v1", date: "2026-09-01", km: 9000 },
      { ...oilChange, id: "b", vehicleId: "v1" },
      {
        ...oilChange,
        id: "c",
        vehicleId: "v1",
        date: "2026-10-01",
        km: 10000,
        items: ["gear-oil"],
      },
    ]);
    expect(last["engine-oil"]).toEqual({ km: 11800, date: "2026-12-01" });
    expect(last["gear-oil"]).toEqual({ km: 10000, date: "2026-10-01" });
  });

  it("有紀錄的項目用紀錄計算，其餘用加入車庫時的起算點", () => {
    const g = addRecord(withVehicle(), "v1", oilChange, "r1", TODAY);
    const schedule = vehicleSchedule(g, g.vehicles[0]!, TODAY);
    const oil = schedule.find((s) => s.item.id === "engine-oil")!;
    const gear = schedule.find((s) => s.item.id === "gear-oil")!;
    expect(oil.dueKm).toBe(12800);
    expect(oil.status).toBe("ok");
    expect(gear.dueKm).toBe(9000);
    expect(gear.status).toBe("overdue");
  });
});

describe("parseGarage", () => {
  it("空值或壞掉的資料回傳空車庫", () => {
    expect(parseGarage(null)).toEqual(EMPTY_GARAGE);
    expect(parseGarage("not json")).toEqual(EMPTY_GARAGE);
    expect(parseGarage(JSON.stringify({ version: 2 }))).toEqual(EMPTY_GARAGE);
  });

  it("可讀回存入的資料", () => {
    const g = addRecord(withVehicle(), "v1", oilChange, "r1", TODAY);
    expect(parseGarage(JSON.stringify(g))).toEqual(g);
  });
});

describe("編輯與自訂間隔", () => {
  it("舊資料沒有 intervals 欄位時自動補空物件", () => {
    const old = withVehicle();
    const raw = JSON.parse(JSON.stringify(old));
    delete raw.vehicles[0].intervals;
    const parsed = parseGarage(JSON.stringify(raw));
    expect(parsed.vehicles[0]!.intervals).toEqual({});
  });

  it("修改車名與起算點", () => {
    const d = updateVehicle(
      withVehicle(),
      "v1",
      { name: " 新名字 ", baseKm: 7000, baseDate: "2026-07-01" },
      TODAY,
    );
    expect(d.vehicles[0]).toMatchObject({ name: "新名字", baseKm: 7000, baseDate: "2026-07-01" });
  });

  it("起算里程不可大於目前里程", () => {
    expect(() =>
      updateVehicle(
        withVehicle(),
        "v1",
        { name: "x", baseKm: 13000, baseDate: "2026-07-01" },
        TODAY,
      ),
    ).toThrow(GarageInputError);
  });

  it("自訂機油間隔後時程改用新值，空物件還原", () => {
    const d = setIntervals(withVehicle(), "v1", { "engine-oil": { km: 2000, months: 6 } });
    const oil = vehicleSchedule(d, d.vehicles[0]!, TODAY).find((r) => r.item.id === "engine-oil")!;
    expect(oil.item.intervalKm).toBe(2000);
    expect(oil.dueKm).toBe(8000);
    const reset = setIntervals(d, "v1", {});
    const oil2 = vehicleSchedule(reset, reset.vehicles[0]!, TODAY).find(
      (r) => r.item.id === "engine-oil",
    )!;
    expect(oil2.item.intervalKm).toBe(1000);
  });

  it("不合理的間隔會被拒絕", () => {
    expect(() => setIntervals(withVehicle(), "v1", { "engine-oil": { km: 0, months: 3 } })).toThrow(
      GarageInputError,
    );
    expect(() =>
      setIntervals(withVehicle(), "v1", { "engine-oil": { km: 1000, months: 1.5 } }),
    ).toThrow(GarageInputError);
  });

  it("修改紀錄：內容更新，里程較高時自動更新目前里程", () => {
    const d = addRecord(withVehicle(), "v1", oilChange, "r1", TODAY);
    const e = updateRecord(d, "r1", { ...oilChange, km: 12500, cost: 400 }, TODAY);
    expect(e.records).toHaveLength(1);
    expect(e.records[0]).toMatchObject({ id: "r1", km: 12500, cost: 400 });
    expect(e.vehicles[0]!.currentKm).toBe(12500);
  });

  it("修改不存在的紀錄會丟錯", () => {
    expect(() => updateRecord(withVehicle(), "nope", oilChange, TODAY)).toThrow(GarageInputError);
  });
});

describe("備份與還原", () => {
  it("匯出後可完整還原", () => {
    const d = addRecord(withVehicle(), "v1", oilChange, "r1", TODAY);
    const backup = makeBackup(d, { calc: { km: "1" } }, new Date("2026-12-15T00:00:00Z"));
    const restored = parseBackup(JSON.stringify(backup));
    expect(restored.garage).toEqual(d);
    expect(restored.calc).toEqual({ km: "1" });
  });

  it("不是 JSON 或不是本站格式時丟錯", () => {
    expect(() => parseBackup("hello")).toThrow(GarageInputError);
    expect(() => parseBackup(JSON.stringify({ app: "other" }))).toThrow(GarageInputError);
  });

  it("紀錄對不到車時丟錯", () => {
    const d = addRecord(withVehicle(), "v1", oilChange, "r1", TODAY);
    const backup = makeBackup({ ...d, vehicles: [] }, {}, new Date());
    expect(() => parseBackup(JSON.stringify(backup))).toThrow(/不一致/);
  });
});
