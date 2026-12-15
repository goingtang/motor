import { useCallback, useSyncExternalStore } from "react";

import { EMPTY_GARAGE, parseGarage, type GarageData } from "./garage";

/*
 * 車庫的儲存層：目前存在瀏覽器 localStorage。
 * 之後接上帳號與資料庫時，只需改寫這個檔案，頁面不必改動。
 */

export const GARAGE_STORAGE_KEY = "motor-garage-v1";

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedData: GarageData = EMPTY_GARAGE;

function read(): GarageData {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(GARAGE_STORAGE_KEY);
  } catch {
    // 無法存取 localStorage（例如部分無痕模式）
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedData = parseGarage(raw);
  }
  return cachedData;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === GARAGE_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** 寫入失敗時回傳 false（例如儲存空間不足或無痕模式） */
export function writeGarage(data: GarageData): boolean {
  let ok = true;
  try {
    localStorage.setItem(GARAGE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    ok = false;
  }
  listeners.forEach((l) => l());
  return ok;
}

/**
 * 取得車庫資料與更新函式。伺服器端渲染時回傳空車庫，
 * 瀏覽器載入後才讀取 localStorage，並以 ready 區分「還沒讀到」與「真的是空的」。
 */
export function useGarage() {
  const data = useSyncExternalStore(subscribe, read, () => EMPTY_GARAGE);
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const update = useCallback((fn: (d: GarageData) => GarageData) => writeGarage(fn(read())), []);
  return { data, ready, update };
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
