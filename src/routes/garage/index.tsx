import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ChevronRight, Fuel, Plus, Warehouse, Zap } from "lucide-react";
import { useState, type FormEvent } from "react";

import { BackupPanel } from "@/components/backup-panel";
import { Field, VehicleButton } from "@/components/form-fields";
import { SiteShell } from "@/components/site-layout";
import { GarageInputError, addVehicle, vehicleSchedule } from "@/lib/garage";
import { newId, useGarage } from "@/lib/garage-store";
import { todayString, type VehicleType } from "@/lib/maintenance";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/garage/")({
  head: () => ({
    meta: [
      { title: "我的車庫｜機車保養提醒" },
      {
        name: "description",
        content: "管理多台機車的保養時間軸與維修紀錄，隨時更新里程，看清楚下一次該保養什麼。",
      },
    ],
  }),
  component: GaragePage,
});

const nf = new Intl.NumberFormat("zh-TW");

function GaragePage() {
  const { data, ready } = useGarage();
  const [showForm, setShowForm] = useState(false);
  const today = todayString();
  const empty = ready && data.vehicles.length === 0;

  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl px-4 pt-8">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Warehouse className="size-6" aria-hidden />
          </span>
          <div>
            <h1 className="text-3xl font-black">我的車庫</h1>
            <p className="text-sm text-muted-foreground">每台車的保養時間軸與維修紀錄</p>
          </div>
        </div>

        {!ready && <p className="mt-8 text-muted-foreground">讀取中…</p>}

        {ready && data.vehicles.length > 0 && (
          <ul className="mt-6 space-y-3">
            {data.vehicles.map((v) => {
              const schedule = vehicleSchedule(data, v, today);
              const overdue = schedule.filter((s) => s.status === "overdue");
              const soon = schedule.filter((s) => s.status === "soon");
              const top = schedule[0];
              return (
                <li key={v.id}>
                  <Link
                    to="/garage/$vehicleId"
                    params={{ vehicleId: v.id }}
                    className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/60"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-background text-primary">
                      {v.vehicleType === "fuel" ? (
                        <Fuel className="size-5" aria-label="燃油機車" />
                      ) : (
                        <Zap className="size-5" aria-label="電動機車" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-lg font-bold">{v.name}</p>
                      <p className="font-gauge text-muted-foreground">
                        {nf.format(v.currentKm)} km
                      </p>
                      <p
                        className={cn(
                          "mt-1 text-sm",
                          overdue.length > 0
                            ? "text-destructive"
                            : soon.length > 0
                              ? "text-warning"
                              : "text-success",
                        )}
                      >
                        {overdue.length > 0
                          ? `${overdue.map((s) => s.item.name).join("、")}已到期`
                          : soon.length > 0
                            ? `${soon.map((s) => s.item.name).join("、")}快到了`
                            : top
                              ? `各項目正常，下一個是${top.item.name}`
                              : "各項目正常"}
                      </p>
                    </div>
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {empty && (
          <div className="mt-6 rounded-xl border border-dashed border-border p-6 text-center">
            <p className="font-bold">車庫還是空的</p>
            <p className="mt-1 text-sm text-muted-foreground">
              加入你的第一台車，之後每次保養記一筆，就能看到完整的保養時間軸。
            </p>
          </div>
        )}

        {ready &&
          (empty || showForm ? (
            <AddVehicleForm onCancel={empty ? undefined : () => setShowForm(false)} />
          ) : (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-xl border-2 border-primary text-base font-bold text-primary"
            >
              <Plus className="size-5" aria-hidden />
              加入另一台車
            </button>
          ))}

        {ready && <BackupPanel />}

        <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
          車庫資料只存在這台裝置的瀏覽器中，不會上傳到本站。清除瀏覽器資料或換裝置前，請先下載備份。
        </p>
      </main>
    </SiteShell>
  );
}

function AddVehicleForm({ onCancel }: { onCancel: (() => void) | undefined }) {
  const { update } = useGarage();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [vehicleType, setVehicleType] = useState<VehicleType>("fuel");
  const [currentKm, setCurrentKm] = useState("");
  const [baseKm, setBaseKm] = useState("");
  const [baseDate, setBaseDate] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (currentKm.trim() === "" || baseKm.trim() === "") {
      setError("請填寫目前里程與上次保養里程（不確定可填 0）");
      return;
    }
    const id = newId();
    try {
      const ok = update((d) =>
        addVehicle(
          d,
          {
            name,
            vehicleType,
            currentKm: Number(currentKm.replace(/,/g, "")),
            baseKm: Number(baseKm.replace(/,/g, "")),
            baseDate,
          },
          id,
          todayString(),
        ),
      );
      if (!ok) {
        setError("瀏覽器無法儲存資料，請確認不是無痕模式");
        return;
      }
      void navigate({ to: "/garage/$vehicleId", params: { vehicleId: id } });
    } catch (err) {
      setError(err instanceof GarageInputError ? err.message : "新增失敗，請檢查輸入內容");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-4 space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-6"
    >
      <h2 className="text-lg font-bold">加入車輛</h2>
      <Field
        id="v-name"
        label="車輛名稱"
        placeholder="例如：通勤車、老婆的車"
        maxLength={30}
        value={name}
        onChange={setName}
      />
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-muted-foreground">車種</legend>
        <div className="grid grid-cols-2 gap-2">
          <VehicleButton
            active={vehicleType === "fuel"}
            onClick={() => setVehicleType("fuel")}
            icon={<Fuel className="size-5" aria-hidden />}
            label="燃油機車"
          />
          <VehicleButton
            active={vehicleType === "electric"}
            onClick={() => setVehicleType("electric")}
            icon={<Zap className="size-5" aria-hidden />}
            label="電動機車"
          />
        </div>
      </fieldset>
      <Field
        id="v-current"
        label="目前里程（公里）"
        inputMode="numeric"
        placeholder="12345"
        value={currentKm}
        onChange={setCurrentKm}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          id="v-base-km"
          label="上次保養里程（公里）"
          inputMode="numeric"
          placeholder="11000"
          value={baseKm}
          onChange={setBaseKm}
        />
        <Field
          id="v-base-date"
          label="上次保養日期"
          type="date"
          max={todayString()}
          value={baseDate}
          onChange={setBaseDate}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        這是各項目的起算點。不確定的話，可填新車領牌日期與 0 公里；之後新增保養紀錄時會自動更新。
      </p>
      {error && (
        <p role="alert" className="rounded-lg bg-destructive/15 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="h-14 flex-1 rounded-xl border border-border font-bold"
          >
            取消
          </button>
        )}
        <button
          type="submit"
          className="h-14 flex-[2] rounded-xl bg-primary text-lg font-bold text-primary-foreground"
        >
          加入車庫
        </button>
      </div>
    </form>
  );
}
