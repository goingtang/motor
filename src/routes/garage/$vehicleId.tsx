import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Gauge, Plus, Store, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Field } from "@/components/form-fields";
import { ScheduleList } from "@/components/schedule-list";
import { SiteShell } from "@/components/site-layout";
import {
  GarageInputError,
  addRecord,
  getVehicle,
  itemNames,
  recordsOf,
  removeRecord,
  removeVehicle,
  totalCost,
  updateMileage,
  vehicleSchedule,
  type ServiceRecord,
  type Vehicle,
} from "@/lib/garage";
import { newId, useGarage } from "@/lib/garage-store";
import {
  GENERIC_ITEMS,
  scheduleSummary,
  todayString,
  type MaintenanceItemId,
} from "@/lib/maintenance";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/garage/$vehicleId")({
  head: () => ({
    meta: [
      { title: "車輛保養紀錄｜我的車庫｜機車保養提醒" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: VehiclePage,
});

const nf = new Intl.NumberFormat("zh-TW");

function parseNum(v: string): number {
  return Number(v.replace(/,/g, "").trim());
}

function errorText(err: unknown, fallback: string): string {
  return err instanceof GarageInputError ? err.message : fallback;
}

function VehiclePage() {
  const { vehicleId } = Route.useParams();
  const { data, ready } = useGarage();
  const vehicle = getVehicle(data, vehicleId);

  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl px-4 pt-6">
        <Link
          to="/garage"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden />
          我的車庫
        </Link>
        {!ready && <p className="mt-8 text-muted-foreground">讀取中…</p>}
        {ready && !vehicle && (
          <div className="mt-8 rounded-xl border border-dashed border-border p-6 text-center">
            <p className="font-bold">找不到這台車</p>
            <p className="mt-1 text-sm text-muted-foreground">
              可能已經刪除，或是在另一台裝置上建立的（車庫資料只存在建立時的瀏覽器）。
            </p>
          </div>
        )}
        {ready && vehicle && <VehicleDetail vehicle={vehicle} />}
      </main>
    </SiteShell>
  );
}

function VehicleDetail({ vehicle }: { vehicle: Vehicle }) {
  const { data } = useGarage();
  const today = todayString();
  const records = recordsOf(data, vehicle.id);
  const schedule = vehicleSchedule(data, vehicle, today);
  const [showRecordForm, setShowRecordForm] = useState(false);

  return (
    <>
      <h1 className="mt-4 text-3xl font-black break-words">{vehicle.name}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {vehicle.vehicleType === "fuel" ? "燃油機車" : "電動機車"}・里程更新於{" "}
        {vehicle.kmUpdatedAt.replace(/-/g, "/")}
      </p>

      <MileageForm vehicle={vehicle} />

      <section className="mt-10">
        <h2 className="text-xl font-bold">接下來的保養</h2>
        <p className="mt-1 text-sm text-muted-foreground">{scheduleSummary(schedule)}</p>
        <div className="mt-4">
          <ScheduleList results={schedule} />
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-2">
          <h2 className="text-xl font-bold">保養紀錄</h2>
          {records.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {records.length} 筆・累計{" "}
              <span className="font-gauge text-foreground">
                NT$ {nf.format(totalCost(records))}
              </span>
            </p>
          )}
        </div>

        {showRecordForm ? (
          <RecordForm vehicle={vehicle} onDone={() => setShowRecordForm(false)} />
        ) : (
          <button
            type="button"
            onClick={() => setShowRecordForm(true)}
            className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary text-lg font-bold text-primary-foreground"
          >
            <Plus className="size-5" aria-hidden />
            新增保養紀錄
          </button>
        )}

        <ol className="mt-6 border-l-2 border-border pl-5">
          {records.map((r) => (
            <RecordItem key={r.id} record={r} />
          ))}
          <li className="relative pb-2">
            <span
              className="absolute top-1.5 -left-[27px] size-3 rounded-full border-2 border-border bg-background"
              aria-hidden
            />
            <p className="font-gauge text-sm text-muted-foreground">
              {vehicle.baseDate.replace(/-/g, "/")}・{nf.format(vehicle.baseKm)} km
            </p>
            <p className="text-sm text-muted-foreground">起算點（加入車庫時填寫的上次保養）</p>
          </li>
        </ol>
      </section>

      <DeleteVehicle vehicle={vehicle} />
    </>
  );
}

function MileageForm({ vehicle }: { vehicle: Vehicle }) {
  const { update } = useGarage();
  const [km, setKm] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (km.trim() === "") {
      setMessage({ ok: false, text: "請輸入目前里程" });
      return;
    }
    try {
      update((d) => updateMileage(d, vehicle.id, parseNum(km), todayString()));
      setKm("");
      setMessage({ ok: true, text: "里程已更新" });
    } catch (err) {
      setMessage({ ok: false, text: errorText(err, "更新失敗，請檢查輸入內容") });
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-5 rounded-2xl border border-border bg-card p-4"
    >
      <label htmlFor="mileage" className="text-sm font-medium text-muted-foreground">
        目前里程
      </label>
      <p className="font-gauge mt-1 text-4xl tracking-widest text-primary">
        {nf.format(vehicle.currentKm)}
        <span className="ml-2 text-lg text-muted-foreground">km</span>
      </p>
      <div className="mt-3 flex gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border-2 border-primary/60 bg-background px-3 focus-within:border-primary">
          <Gauge className="size-5 shrink-0 text-primary" aria-hidden />
          <input
            id="mileage"
            inputMode="numeric"
            autoComplete="off"
            placeholder="輸入新的里程"
            value={km}
            onChange={(e) => {
              setKm(e.target.value);
              setMessage(null);
            }}
            className="font-gauge h-12 w-full min-w-0 bg-transparent text-xl text-foreground outline-none placeholder:text-base placeholder:text-muted-foreground/50"
          />
        </div>
        <button
          type="submit"
          className="h-14 shrink-0 rounded-xl bg-primary px-5 font-bold text-primary-foreground"
        >
          更新
        </button>
      </div>
      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={cn("mt-2 text-sm", message.ok ? "text-success" : "text-destructive")}
        >
          {message.text}
        </p>
      )}
    </form>
  );
}

function RecordForm({ vehicle, onDone }: { vehicle: Vehicle; onDone: () => void }) {
  const { update } = useGarage();
  const items = GENERIC_ITEMS[vehicle.vehicleType];
  const [date, setDate] = useState(todayString());
  const [km, setKm] = useState(String(vehicle.currentKm));
  const [selected, setSelected] = useState<MaintenanceItemId[]>([]);
  const [cost, setCost] = useState("");
  const [shop, setShop] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  function toggle(id: MaintenanceItemId) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (km.trim() === "") {
      setError("請填寫保養時的里程");
      return;
    }
    try {
      update((d) =>
        addRecord(
          d,
          vehicle.id,
          {
            date,
            km: parseNum(km),
            items: selected,
            cost: cost.trim() === "" ? null : parseNum(cost),
            shop,
            note,
          },
          newId(),
          todayString(),
        ),
      );
      onDone();
    } catch (err) {
      setError(errorText(err, "新增失敗，請檢查輸入內容"));
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-4 space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-6"
    >
      <div className="grid grid-cols-2 gap-3">
        <Field
          id="r-date"
          label="保養日期"
          type="date"
          max={todayString()}
          value={date}
          onChange={setDate}
        />
        <Field id="r-km" label="當時里程（公里）" inputMode="numeric" value={km} onChange={setKm} />
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-muted-foreground">保養項目</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {items.map((item) => {
            const on = selected.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(item.id)}
                className={cn(
                  "h-12 rounded-xl border-2 font-bold transition-colors",
                  on
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background hover:border-primary/50",
                )}
              >
                {item.name}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <Field
          id="r-cost"
          label="金額（元，選填）"
          inputMode="numeric"
          placeholder="350"
          value={cost}
          onChange={setCost}
        />
        <Field
          id="r-shop"
          label="店家（選填）"
          placeholder="例如：巷口機車行"
          maxLength={40}
          value={shop}
          onChange={setShop}
        />
      </div>
      <div>
        <label htmlFor="r-note" className="text-sm font-medium text-muted-foreground">
          備註（選填）
        </label>
        <textarea
          id="r-note"
          rows={2}
          maxLength={200}
          placeholder="例如：換前輪胎、機油用 10W-40"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-foreground outline-none focus:border-primary"
        />
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/15 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onDone}
          className="h-14 flex-1 rounded-xl border border-border font-bold"
        >
          取消
        </button>
        <button
          type="submit"
          className="h-14 flex-[2] rounded-xl bg-primary text-lg font-bold text-primary-foreground"
        >
          儲存紀錄
        </button>
      </div>
    </form>
  );
}

function RecordItem({ record }: { record: ServiceRecord }) {
  const { update } = useGarage();
  const names = itemNames(record.items);

  function handleDelete() {
    if (window.confirm(`確定刪除 ${record.date.replace(/-/g, "/")} 這筆保養紀錄？`)) {
      update((d) => removeRecord(d, record.id));
    }
  }

  return (
    <li className="relative pb-6">
      <span
        className="absolute top-1.5 -left-[27px] size-3 rounded-full bg-primary ring-4 ring-background"
        aria-hidden
      />
      <div className="flex items-start justify-between gap-2">
        <p className="font-gauge text-sm text-muted-foreground">
          {record.date.replace(/-/g, "/")}・{nf.format(record.km)} km
        </p>
        <button
          type="button"
          onClick={handleDelete}
          className="-mt-1 rounded-md p-1.5 text-muted-foreground hover:text-destructive"
          aria-label={`刪除 ${record.date} 的保養紀錄`}
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>
      {names.length > 0 && (
        <ul className="mt-1 flex flex-wrap gap-1.5">
          {names.map((n) => (
            <li key={n} className="rounded-full bg-primary/15 px-2.5 py-0.5 text-sm text-primary">
              {n}
            </li>
          ))}
        </ul>
      )}
      {(record.cost !== null || record.shop) && (
        <p className="mt-2 flex flex-wrap items-center gap-x-3 text-sm">
          {record.cost !== null && <span className="font-gauge">NT$ {nf.format(record.cost)}</span>}
          {record.shop && (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Store className="size-3.5" aria-hidden />
              {record.shop}
            </span>
          )}
        </p>
      )}
      {record.note && <p className="mt-1 text-sm text-muted-foreground">{record.note}</p>}
    </li>
  );
}

function DeleteVehicle({ vehicle }: { vehicle: Vehicle }) {
  const { update } = useGarage();
  const navigate = useNavigate();

  function handleDelete() {
    if (window.confirm(`確定刪除「${vehicle.name}」與它的所有保養紀錄？刪除後無法復原。`)) {
      update((d) => removeVehicle(d, vehicle.id));
      void navigate({ to: "/garage" });
    }
  }

  return (
    <section className="mt-12 border-t border-border pt-6">
      <button
        type="button"
        onClick={handleDelete}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-destructive"
      >
        <Trash2 className="size-4" aria-hidden />
        刪除這台車
      </button>
    </section>
  );
}
