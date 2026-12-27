import { describe, expect, it } from "vitest";

import { CostInputError, fuelEconomy, maintenancePerMonthFromRecords, monthlyCost } from "./costs";

const base = {
  monthlyKm: 600,
  insurancePerYear: 1200,
  taxesPerYear: 0,
  maintenancePerMonth: 200,
  otherPerMonth: 100,
};

describe("fuelEconomy", () => {
  it("里程除以加油量", () => {
    expect(fuelEconomy(150, 3)).toBe(50);
  });
  it("加油量為 0 時丟錯", () => {
    expect(() => fuelEconomy(150, 0)).toThrow(CostInputError);
  });
});

describe("monthlyCost", () => {
  it("燃油車：油錢＝月里程÷油耗×油價", () => {
    const r = monthlyCost({ ...base, energy: { kind: "fuel", kmPerLiter: 40, pricePerLiter: 30 } });
    expect(r.energy).toBe(450);
    expect(r.insurance).toBe(100);
    expect(r.total).toBe(850);
    expect(r.perKm).toBeCloseTo(850 / 600);
  });

  it("電動車依里程計電費", () => {
    const r = monthlyCost({
      ...base,
      energy: { kind: "electric-km", kmPerKwh: 20, pricePerKwh: 5 },
    });
    expect(r.energy).toBe(150);
  });

  it("電動車固定月費", () => {
    const r = monthlyCost({ ...base, energy: { kind: "electric-flat", perMonth: 299 } });
    expect(r.energy).toBe(299);
    expect(r.total).toBe(299 + 100 + 200 + 100);
  });

  it("年繳稅費平均到每月", () => {
    const r = monthlyCost({
      ...base,
      taxesPerYear: 600,
      energy: { kind: "electric-flat", perMonth: 0 },
    });
    expect(r.taxes).toBe(50);
  });

  it("月里程 0 時每公里成本為 null", () => {
    const r = monthlyCost({
      ...base,
      monthlyKm: 0,
      energy: { kind: "fuel", kmPerLiter: 40, pricePerLiter: 30 },
    });
    expect(r.perKm).toBeNull();
  });

  it("負數或油耗為 0 時丟錯", () => {
    expect(() =>
      monthlyCost({
        ...base,
        monthlyKm: -1,
        energy: { kind: "fuel", kmPerLiter: 40, pricePerLiter: 30 },
      }),
    ).toThrow(CostInputError);
    expect(() =>
      monthlyCost({ ...base, energy: { kind: "fuel", kmPerLiter: 0, pricePerLiter: 30 } }),
    ).toThrow(CostInputError);
  });
});

describe("maintenancePerMonthFromRecords", () => {
  it("沒有金額時回傳 null", () => {
    expect(
      maintenancePerMonthFromRecords([{ date: "2026-01-01", cost: null }], "2026-12-27"),
    ).toBeNull();
  });

  it("不足一個月以一個月計", () => {
    const r = maintenancePerMonthFromRecords([{ date: "2026-12-20", cost: 350 }], "2026-12-27");
    expect(r?.perMonth).toBe(350);
  });

  it("依最早一筆到今天的月數平均", () => {
    const r = maintenancePerMonthFromRecords(
      [
        { date: "2025-12-27", cost: 1200 },
        { date: "2026-06-01", cost: 2400 },
        { date: "2026-09-01", cost: null },
      ],
      "2026-12-27",
    );
    expect(r?.count).toBe(2);
    expect(r?.perMonth).toBeCloseTo(3600 / (365 / 30.4375));
  });
});
