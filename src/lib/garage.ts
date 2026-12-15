import { differenceInCalendarDays, isValid, parseISO } from "date-fns";
import { z } from "zod";

import {
  GENERIC_ITEMS,
  computeSchedule,
  type LastService,
  type MaintenanceItemId,
  type ScheduleResult,
  type VehicleType,
} from "./maintenance";

/*
 * 我的車庫：資料模型與純函式。
 * 目前存在瀏覽器（見 garage-store.ts）；之後改用帳號與資料庫時，只需替換儲存層。
 */

const ITEM_IDS = [
  "engine-oil",
  "gear-oil",
  "air-filter",
  "spark-plug",
  "belt",
  "brake-fluid",
] as const satisfies readonly MaintenanceItemId[];

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const vehicleSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  vehicleType: z.enum(["fuel", "electric"]),
  /** 目前里程 */
  currentKm: z.number().nonnegative(),
  /** 最後一次更新里程的日期 */
  kmUpdatedAt: isoDate,
  /** 起算點：加入車庫時的上次全車保養（或領牌）里程與日期 */
  baseKm: z.number().nonnegative(),
  baseDate: isoDate,
  createdAt: z.string(),
});

const recordSchema = z.object({
  id: z.string().min(1),
  vehicleId: z.string().min(1),
  date: isoDate,
  km: z.number().nonnegative(),
  items: z.array(z.enum(ITEM_IDS)),
  /** 金額（新台幣），未填為 null */
  cost: z.number().nonnegative().nullable(),
  shop: z.string(),
  note: z.string(),
});

const garageSchema = z.object({
  version: z.literal(1),
  vehicles: z.array(vehicleSchema),
  records: z.array(recordSchema),
});

export type Vehicle = z.infer<typeof vehicleSchema>;
export type ServiceRecord = z.infer<typeof recordSchema>;
export type GarageData = z.infer<typeof garageSchema>;

export const EMPTY_GARAGE: GarageData = { version: 1, vehicles: [], records: [] };

export class GarageInputError extends Error {}

/** 讀取已儲存的資料；格式不符時回傳空車庫，避免整頁壞掉 */
export function parseGarage(raw: string | null): GarageData {
  if (!raw) return EMPTY_GARAGE;
  try {
    const parsed = garageSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : EMPTY_GARAGE;
  } catch {
    return EMPTY_GARAGE;
  }
}

function checkKm(km: number, label: string) {
  if (!Number.isFinite(km) || km < 0) throw new GarageInputError(`${label}需為 0 以上的數字`);
}

function checkDate(date: string, label: string, today: string) {
  const d = parseISO(date);
  if (!isoDate.safeParse(date).success || !isValid(d)) {
    throw new GarageInputError(`請填寫${label}`);
  }
  if (differenceInCalendarDays(d, parseISO(today)) > 0) {
    throw new GarageInputError(`${label}不可晚於今天`);
  }
}

export interface NewVehicle {
  name: string;
  vehicleType: VehicleType;
  currentKm: number;
  baseKm: number;
  baseDate: string;
}

export function addVehicle(
  data: GarageData,
  input: NewVehicle,
  id: string,
  today: string,
): GarageData {
  const name = input.name.trim();
  if (!name) throw new GarageInputError("請幫這台車取個名字");
  if (name.length > 30) throw new GarageInputError("車輛名稱請在 30 字以內");
  checkKm(input.currentKm, "目前里程");
  checkKm(input.baseKm, "上次保養里程");
  if (input.baseKm > input.currentKm) {
    throw new GarageInputError("上次保養里程不可大於目前里程");
  }
  checkDate(input.baseDate, "上次保養日期", today);

  const vehicle: Vehicle = {
    id,
    name,
    vehicleType: input.vehicleType,
    currentKm: input.currentKm,
    kmUpdatedAt: today,
    baseKm: input.baseKm,
    baseDate: input.baseDate,
    createdAt: today,
  };
  return { ...data, vehicles: [...data.vehicles, vehicle] };
}

export function getVehicle(data: GarageData, id: string): Vehicle | undefined {
  return data.vehicles.find((v) => v.id === id);
}

export function recordsOf(data: GarageData, vehicleId: string): ServiceRecord[] {
  return data.records
    .filter((r) => r.vehicleId === vehicleId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.km - a.km);
}

/** 里程不能低於起算點或任何一筆保養紀錄 */
function minAllowedKm(data: GarageData, vehicle: Vehicle): number {
  return Math.max(vehicle.baseKm, ...recordsOf(data, vehicle.id).map((r) => r.km));
}

export function updateMileage(
  data: GarageData,
  vehicleId: string,
  km: number,
  today: string,
): GarageData {
  const vehicle = getVehicle(data, vehicleId);
  if (!vehicle) throw new GarageInputError("找不到這台車");
  checkKm(km, "目前里程");
  const min = minAllowedKm(data, vehicle);
  if (km < min) {
    throw new GarageInputError(`目前里程不可小於已記錄的 ${min.toLocaleString("zh-TW")} km`);
  }
  return {
    ...data,
    vehicles: data.vehicles.map((v) =>
      v.id === vehicleId ? { ...v, currentKm: km, kmUpdatedAt: today } : v,
    ),
  };
}

export function removeVehicle(data: GarageData, vehicleId: string): GarageData {
  return {
    ...data,
    vehicles: data.vehicles.filter((v) => v.id !== vehicleId),
    records: data.records.filter((r) => r.vehicleId !== vehicleId),
  };
}

export interface NewRecord {
  date: string;
  km: number;
  items: MaintenanceItemId[];
  cost: number | null;
  shop: string;
  note: string;
}

/** 新增保養紀錄；紀錄里程高於目前里程時，自動把目前里程更新為紀錄里程 */
export function addRecord(
  data: GarageData,
  vehicleId: string,
  input: NewRecord,
  id: string,
  today: string,
): GarageData {
  const vehicle = getVehicle(data, vehicleId);
  if (!vehicle) throw new GarageInputError("找不到這台車");
  checkDate(input.date, "保養日期", today);
  checkKm(input.km, "保養里程");
  if (input.cost !== null && (!Number.isFinite(input.cost) || input.cost < 0)) {
    throw new GarageInputError("金額需為 0 以上的數字");
  }
  const note = input.note.trim();
  if (input.items.length === 0 && !note) {
    throw new GarageInputError("請勾選保養項目，或在備註寫下做了什麼");
  }
  const allowed = new Set(GENERIC_ITEMS[vehicle.vehicleType].map((i) => i.id));
  const items = input.items.filter((i) => allowed.has(i));

  const record: ServiceRecord = {
    id,
    vehicleId,
    date: input.date,
    km: input.km,
    items,
    cost: input.cost,
    shop: input.shop.trim(),
    note,
  };
  const bumped = input.km > vehicle.currentKm;
  return {
    ...data,
    vehicles: bumped
      ? data.vehicles.map((v) =>
          v.id === vehicleId
            ? {
                ...v,
                currentKm: input.km,
                kmUpdatedAt: input.date > v.kmUpdatedAt ? input.date : v.kmUpdatedAt,
              }
            : v,
        )
      : data.vehicles,
    records: [...data.records, record],
  };
}

export function removeRecord(data: GarageData, recordId: string): GarageData {
  return { ...data, records: data.records.filter((r) => r.id !== recordId) };
}

/** 每個項目取最近一次（日期最新，同日取里程較高）的更換紀錄 */
export function lastServicesFromRecords(
  records: ServiceRecord[],
): Partial<Record<MaintenanceItemId, LastService>> {
  const result: Partial<Record<MaintenanceItemId, LastService>> = {};
  for (const r of records) {
    for (const id of r.items) {
      const prev = result[id];
      if (!prev || r.date > prev.date || (r.date === prev.date && r.km > prev.km)) {
        result[id] = { km: r.km, date: r.date };
      }
    }
  }
  return result;
}

export function vehicleSchedule(
  data: GarageData,
  vehicle: Vehicle,
  today: string,
): ScheduleResult[] {
  const last = lastServicesFromRecords(recordsOf(data, vehicle.id));
  return computeSchedule(
    GENERIC_ITEMS[vehicle.vehicleType],
    last,
    { km: vehicle.baseKm, date: vehicle.baseDate },
    vehicle.currentKm,
    today,
  );
}

export function totalCost(records: ServiceRecord[]): number {
  return records.reduce((sum, r) => sum + (r.cost ?? 0), 0);
}

export function itemNames(ids: MaintenanceItemId[]): string[] {
  const names = new Map(
    [...GENERIC_ITEMS.fuel, ...GENERIC_ITEMS.electric].map((i) => [i.id, i.name]),
  );
  return ids.map((id) => names.get(id) ?? id);
}
