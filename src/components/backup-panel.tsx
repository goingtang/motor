import { Download, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";

import { GarageInputError, makeBackup, parseBackup, type Backup } from "@/lib/garage";
import { useGarage, writeGarage } from "@/lib/garage-store";
import { downloadText } from "@/lib/ics";
import { todayString } from "@/lib/maintenance";
import { CALC_STORAGE_KEY, COSTS_STORAGE_KEY } from "@/lib/storage-keys";
import { cn } from "@/lib/utils";

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : undefined;
  } catch {
    return undefined;
  }
}

function writeJson(key: string, value: unknown) {
  if (value === undefined) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 寫入失敗時保留原資料
  }
}

/** 車庫頁底部：匯出／匯入備份檔 */
export function BackupPanel() {
  const { data } = useGarage();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function handleExport() {
    const backup = makeBackup(
      data,
      { calc: readJson(CALC_STORAGE_KEY), costs: readJson(COSTS_STORAGE_KEY) },
      new Date(),
    );
    downloadText(
      `motor-backup-${todayString().replace(/-/g, "")}.json`,
      JSON.stringify(backup, null, 2),
      "application/json",
    );
    setMessage({
      ok: true,
      text: `已下載備份（${backup.garage.vehicles.length} 台車、${backup.garage.records.length} 筆紀錄）`,
    });
  }

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMessage(null);
    let backup: Backup;
    try {
      if (file.size > 5_000_000) throw new GarageInputError("檔案太大，這不像是本站的備份檔");
      backup = parseBackup(await file.text());
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof GarageInputError ? err.message : "無法讀取這個檔案",
      });
      return;
    }
    const { vehicles, records } = backup.garage;
    const ok = window.confirm(
      `這個備份有 ${vehicles.length} 台車、${records.length} 筆保養紀錄` +
        `（備份於 ${backup.exportedAt.slice(0, 10).replace(/-/g, "/")}）。\n\n` +
        "還原後會取代這台裝置上目前的車庫資料，確定要還原嗎？",
    );
    if (!ok) return;
    if (!writeGarage(backup.garage)) {
      setMessage({ ok: false, text: "瀏覽器無法儲存資料，請確認不是無痕模式" });
      return;
    }
    writeJson(CALC_STORAGE_KEY, backup.calc);
    writeJson(COSTS_STORAGE_KEY, backup.costs);
    setMessage({ ok: true, text: `已還原 ${vehicles.length} 台車、${records.length} 筆紀錄` });
  }

  return (
    <section className="mt-10 rounded-2xl border border-border bg-card p-4">
      <h2 className="font-bold">備份與還原</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        資料只存在這台裝置。換手機或清除瀏覽器資料前，先下載備份檔，之後在新裝置按「從備份還原」即可。
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleExport}
          className="flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-primary text-sm font-bold text-primary hover:bg-primary/10"
        >
          <Download className="size-4" aria-hidden />
          下載備份
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex h-12 items-center justify-center gap-2 rounded-xl border border-border text-sm font-bold hover:border-primary/50"
        >
          <Upload className="size-4" aria-hidden />
          從備份還原
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        tabIndex={-1}
        aria-label="選擇備份檔"
        onChange={(e) => void handleFile(e)}
      />
      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={cn("mt-2 text-sm", message.ok ? "text-success" : "text-destructive")}
        >
          {message.text}
        </p>
      )}
    </section>
  );
}
