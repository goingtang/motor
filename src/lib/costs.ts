import { differenceInCalendarDays, parseISO } from "date-fns";

/*
 * 養車成本試算：純函式。油價、電價、保險費等金額一律由使用者輸入，
 * 本站不內建任何價格。
 */

export type EnergyInput =
  | { kind: "fuel"; kmPerLiter: number; pricePerLiter: number }
  | { kind: "electric-km"; kmPerKwh: number; pricePerKwh: number }
  | { kind: "electric-flat"; perMonth: number };

export interface CostInput {
  monthlyKm: number;
  energy: EnergyInput;
  insurancePerYear: number;
  /** 牌照稅、燃料費等年繳費用 */
  taxesPerYear: number;
  maintenancePerMonth: number;
  /** 停車費等其他月費用 */
  otherPerMonth: number;
}

export interface CostResult {
  energy: number;
  insurance: number;
  taxes: number;
  maintenance: number;
  other: number;
  total: number;
  /** 每公里成本；月里程為 0 時為 null */
  perKm: number | null;
}

export class CostInputError extends Error {}

function nonNeg(v: number, label: string) {
  if (!Number.isFinite(v) || v < 0) throw new CostInputError(`${label}需為 0 以上的數字`);
}

function positive(v: number, label: string) {
  if (!Number.isFinite(v) || v <= 0) throw new CostInputError(`${label}需大於 0`);
}

/** 油耗（每公升可跑公里數） */
export function fuelEconomy(km: number, liters: number): number {
  positive(km, "行駛里程");
  positive(liters, "加油量");
  return km / liters;
}

export function monthlyCost(input: CostInput): CostResult {
  nonNeg(input.monthlyKm, "每月里程");
  nonNeg(input.insurancePerYear, "保險年費");
  nonNeg(input.taxesPerYear, "稅費");
  nonNeg(input.maintenancePerMonth, "保養費");
  nonNeg(input.otherPerMonth, "其他費用");

  let energy: number;
  const e = input.energy;
  if (e.kind === "fuel") {
    positive(e.kmPerLiter, "油耗");
    nonNeg(e.pricePerLiter, "油價");
    energy = (input.monthlyKm / e.kmPerLiter) * e.pricePerLiter;
  } else if (e.kind === "electric-km") {
    positive(e.kmPerKwh, "每度電可跑里程");
    nonNeg(e.pricePerKwh, "電價");
    energy = (input.monthlyKm / e.kmPerKwh) * e.pricePerKwh;
  } else {
    nonNeg(e.perMonth, "電池或充電月費");
    energy = e.perMonth;
  }

  const insurance = input.insurancePerYear / 12;
  const taxes = input.taxesPerYear / 12;
  const total = energy + insurance + taxes + input.maintenancePerMonth + input.otherPerMonth;
  return {
    energy,
    insurance,
    taxes,
    maintenance: input.maintenancePerMonth,
    other: input.otherPerMonth,
    total,
    perKm: input.monthlyKm > 0 ? total / input.monthlyKm : null,
  };
}

/**
 * 從保養紀錄估算每月平均保養費：有填金額的紀錄加總，
 * 除以「最早一筆到今天」的月數（不足一個月以一個月計）。沒有金額時回傳 null。
 */
export function maintenancePerMonthFromRecords(
  records: { date: string; cost: number | null }[],
  today: string,
): { perMonth: number; months: number; count: number } | null {
  const priced = records.filter((r) => r.cost !== null);
  if (priced.length === 0) return null;
  const earliest = priced.reduce((min, r) => (r.date < min ? r.date : min), priced[0]!.date);
  const days = differenceInCalendarDays(parseISO(today), parseISO(earliest));
  const months = Math.max(1, days / 30.4375);
  const sum = priced.reduce((s, r) => s + (r.cost ?? 0), 0);
  return { perMonth: sum / months, months, count: priced.length };
}
