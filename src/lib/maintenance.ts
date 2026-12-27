import { addDays, addMonths, differenceInCalendarDays, isValid, parseISO } from "date-fns";

export type VehicleType = "fuel" | "electric";

export type MaintenanceItemId =
  "engine-oil" | "gear-oil" | "air-filter" | "spark-plug" | "belt" | "brake-fluid";

export interface MaintenanceItem {
  id: MaintenanceItemId;
  name: string;
  /** 每隔多少公里更換 */
  intervalKm: number;
  /** 每隔幾個月更換 */
  intervalMonths: number;
}

/**
 * 通用參考間隔：未列車型時使用。各車款實際間隔請以原廠車主手冊為準，
 * 使用者可在畫面上自行調整。
 */
export const GENERIC_ITEMS: Record<VehicleType, MaintenanceItem[]> = {
  fuel: [
    { id: "engine-oil", name: "機油", intervalKm: 1000, intervalMonths: 3 },
    { id: "gear-oil", name: "齒輪油", intervalKm: 3000, intervalMonths: 6 },
    { id: "air-filter", name: "空氣濾清器", intervalKm: 6000, intervalMonths: 12 },
    { id: "spark-plug", name: "火星塞", intervalKm: 8000, intervalMonths: 12 },
    { id: "belt", name: "傳動皮帶", intervalKm: 15000, intervalMonths: 24 },
    { id: "brake-fluid", name: "煞車油", intervalKm: 10000, intervalMonths: 24 },
  ],
  electric: [
    { id: "gear-oil", name: "齒輪油", intervalKm: 5000, intervalMonths: 12 },
    { id: "belt", name: "傳動皮帶", intervalKm: 15000, intervalMonths: 24 },
    { id: "brake-fluid", name: "煞車油", intervalKm: 10000, intervalMonths: 24 },
  ],
};

export interface LastService {
  /** 上次更換時的里程（公里） */
  km: number;
  /** 上次更換日期，YYYY-MM-DD */
  date: string;
}

export type ServiceStatus = "overdue" | "soon" | "ok";

export interface ScheduleResult {
  item: MaintenanceItem;
  dueKm: number;
  /** YYYY-MM-DD */
  dueDate: string;
  kmLeft: number;
  daysLeft: number;
  /** 哪個條件先到（以已用比例較高者為準） */
  triggeredBy: "km" | "time";
  /** 0 以上；1 代表剛好到期 */
  progress: number;
  status: ServiceStatus;
  /** 計算所依據的上次更換 */
  last: LastService;
  /** 目前里程（計算當下） */
  currentKm: number;
}

/** 已用比例達此值即視為「即將到期」 */
export const SOON_THRESHOLD = 0.8;

export class ScheduleInputError extends Error {}

function toDate(value: string, label: string): Date {
  const d = parseISO(value);
  if (!isValid(d)) throw new ScheduleInputError(`${label}日期格式不正確`);
  return d;
}

function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * 計算單一項目的下次保養點：里程與月數各自算出到期點，
 * 以「已用比例」較高者（即先到者）決定提醒依據與狀態。
 */
export function computeItem(
  item: MaintenanceItem,
  last: LastService,
  currentKm: number,
  today: string,
): ScheduleResult {
  if (!Number.isFinite(currentKm) || currentKm < 0) {
    throw new ScheduleInputError("目前里程需為 0 以上的數字");
  }
  if (!Number.isFinite(last.km) || last.km < 0) {
    throw new ScheduleInputError(`${item.name}上次更換里程需為 0 以上的數字`);
  }
  if (last.km > currentKm) {
    throw new ScheduleInputError(`${item.name}上次更換里程不可大於目前里程`);
  }
  if (item.intervalKm <= 0 || item.intervalMonths <= 0) {
    throw new ScheduleInputError(`${item.name}的保養間隔需大於 0`);
  }

  const todayDate = toDate(today, "今天");
  const lastDate = toDate(last.date, `${item.name}上次更換`);
  if (differenceInCalendarDays(lastDate, todayDate) > 0) {
    throw new ScheduleInputError(`${item.name}上次更換日期不可晚於今天`);
  }

  const dueKm = last.km + item.intervalKm;
  const dueDateObj = addMonths(lastDate, item.intervalMonths);
  const intervalDays = differenceInCalendarDays(dueDateObj, lastDate);

  const kmLeft = dueKm - currentKm;
  const daysLeft = differenceInCalendarDays(dueDateObj, todayDate);

  const kmRatio = (currentKm - last.km) / item.intervalKm;
  const timeRatio = differenceInCalendarDays(todayDate, lastDate) / intervalDays;

  const triggeredBy = kmRatio >= timeRatio ? "km" : "time";
  const progress = Math.max(kmRatio, timeRatio);

  const status: ServiceStatus =
    progress >= 1 ? "overdue" : progress >= SOON_THRESHOLD ? "soon" : "ok";

  return {
    item,
    dueKm,
    dueDate: formatDate(dueDateObj),
    kmLeft,
    daysLeft,
    triggeredBy,
    progress,
    status,
    last: { km: last.km, date: last.date },
    currentKm,
  };
}

/** 計算全部項目，依急迫程度（已用比例由高到低）排序 */
export function computeSchedule(
  items: MaintenanceItem[],
  lastServices: Partial<Record<MaintenanceItemId, LastService>>,
  fallback: LastService,
  currentKm: number,
  today: string,
): ScheduleResult[] {
  return items
    .map((item) => computeItem(item, lastServices[item.id] ?? fallback, currentKm, today))
    .sort((a, b) => b.progress - a.progress);
}

export function todayString(now: Date = new Date()): string {
  return formatDate(now);
}

/** 試算結果的一句話摘要 */
export function scheduleSummary(results: ScheduleResult[]): string {
  const overdue = results.filter((r) => r.status === "overdue").length;
  const soon = results.filter((r) => r.status === "soon").length;
  return overdue > 0 || soon > 0
    ? `${overdue} 項已到期、${soon} 項快到了，依急迫程度排序。`
    : "目前各項目都還在保養週期內。";
}

/** 推估平均騎乘里程時，至少需要的天數，避免剛保養完就用極少的資料推估 */
const MIN_PACE_DAYS = 7;

export interface DueEstimate {
  /** YYYY-MM-DD */
  date: string;
  /** overdue：已到期，提醒設在今天；km：依騎乘里程推估先到；time：依月數到期 */
  basis: "overdue" | "km" | "time";
  /** 推估使用的平均每日里程（basis 為 km 時才有） */
  kmPerDay?: number;
}

/**
 * 推估「實際」要保養的日期，供行事曆提醒使用：
 * 依上次更換到今天的平均每日里程，推估何時會騎到到期里程，
 * 與月數到期日取較早者。資料不足（未滿 7 天或沒騎）時用月數到期日。
 */
export function estimateDueDate(r: ScheduleResult, today: string): DueEstimate {
  if (r.status === "overdue") return { date: today, basis: "overdue" };
  const todayDate = parseISO(today);
  const days = differenceInCalendarDays(todayDate, parseISO(r.last.date));
  const km = r.currentKm - r.last.km;
  if (days >= MIN_PACE_DAYS && km > 0) {
    const kmPerDay = km / days;
    const kmDate = formatDate(addDays(todayDate, Math.ceil(r.kmLeft / kmPerDay)));
    if (kmDate < r.dueDate) return { date: kmDate, basis: "km", kmPerDay };
  }
  return { date: r.dueDate, basis: "time" };
}
