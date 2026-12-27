import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Bike,
  ChevronDown,
  ExternalLink,
  Fuel,
  Gauge,
  Receipt,
  Warehouse,
  Wrench,
  Zap,
} from "lucide-react";

import {
  GENERIC_ITEMS,
  ScheduleInputError,
  computeSchedule,
  scheduleSummary,
  todayString,
  type LastService,
  type MaintenanceItem,
  type MaintenanceItemId,
  type ScheduleResult,
  type VehicleType,
} from "@/lib/maintenance";
import { Field, VehicleButton } from "@/components/form-fields";
import { CalendarButton, ScheduleList } from "@/components/schedule-list";
import { SiteFooter, SiteHeader } from "@/components/site-layout";
import { GarageInputError, addVehicle, setIntervals, type IntervalOverrides } from "@/lib/garage";
import { newId, useGarage } from "@/lib/garage-store";
import { CALC_STORAGE_KEY } from "@/lib/storage-keys";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "機車保養試算｜機油、齒輪油多久換？輸入里程立即算" },
      {
        name: "description",
        content:
          "免登入輸入目前里程與上次保養，依里程與月數取先到者，算出機油、齒輪油、空濾、火星塞、皮帶、煞車油的下次保養時間。",
      },
      { property: "og:title", content: "機車保養試算｜輸入里程立即算" },
      {
        property: "og:description",
        content: "依里程與月數取先到者，算出下次機油、齒輪油等保養時間。",
      },
    ],
  }),
  component: Index,
});

interface ItemOverride {
  lastKm: string;
  lastDate: string;
  intervalKm: string;
  intervalMonths: string;
}

interface FormState {
  vehicleType: VehicleType;
  currentKm: string;
  lastKm: string;
  lastDate: string;
  overrides: Partial<Record<MaintenanceItemId, ItemOverride>>;
}

const EMPTY_OVERRIDE: ItemOverride = {
  lastKm: "",
  lastDate: "",
  intervalKm: "",
  intervalMonths: "",
};

function initialState(): FormState {
  return { vehicleType: "fuel", currentKm: "", lastKm: "", lastDate: "", overrides: {} };
}

function parseKm(value: string): number {
  return Number(value.replace(/,/g, "").trim());
}

const nf = new Intl.NumberFormat("zh-TW");

function Index() {
  const [form, setForm] = useState<FormState>(initialState);
  const [results, setResults] = useState<ScheduleResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // 讀取上次輸入（只在瀏覽器端）
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CALC_STORAGE_KEY);
      if (raw) setForm({ ...initialState(), ...(JSON.parse(raw) as Partial<FormState>) });
    } catch {
      // 忽略壞掉的暫存
    }
  }, []);

  const items = GENERIC_ITEMS[form.vehicleType];

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function updateOverride(id: MaintenanceItemId, patch: Partial<ItemOverride>) {
    setForm((f) => ({
      ...f,
      overrides: { ...f.overrides, [id]: { ...EMPTY_OVERRIDE, ...f.overrides[id], ...patch } },
    }));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const today = todayString();
    const currentKm = parseKm(form.currentKm);
    if (form.currentKm.trim() === "" || !Number.isFinite(currentKm)) {
      setError("請輸入目前里程");
      return;
    }
    if (form.lastKm.trim() === "" || form.lastDate === "") {
      setError("請填寫上次保養里程與日期（不確定可填新車領牌日期與 0 公里）");
      return;
    }

    const fallback: LastService = { km: parseKm(form.lastKm), date: form.lastDate };
    const lastServices: Partial<Record<MaintenanceItemId, LastService>> = {};
    const customItems: MaintenanceItem[] = items.map((item) => {
      const o = form.overrides[item.id];
      if (!o) return item;
      if (o.lastKm.trim() !== "" || o.lastDate !== "") {
        lastServices[item.id] = {
          km: o.lastKm.trim() !== "" ? parseKm(o.lastKm) : fallback.km,
          date: o.lastDate !== "" ? o.lastDate : fallback.date,
        };
      }
      return {
        ...item,
        intervalKm: o.intervalKm.trim() !== "" ? parseKm(o.intervalKm) : item.intervalKm,
        intervalMonths:
          o.intervalMonths.trim() !== "" ? Number(o.intervalMonths) : item.intervalMonths,
      };
    });

    try {
      const r = computeSchedule(customItems, lastServices, fallback, currentKm, today);
      setResults(r);
      try {
        localStorage.setItem(CALC_STORAGE_KEY, JSON.stringify(form));
      } catch {
        // 無痕模式等情況無法儲存，不影響試算
      }
      requestAnimationFrame(() =>
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    } catch (err) {
      setResults(null);
      setError(err instanceof ScheduleInputError ? err.message : "試算失敗，請檢查輸入內容");
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <main className="mx-auto max-w-2xl px-4 pb-16">
        <section className="pt-8 pb-6">
          <p className="font-gauge text-sm tracking-[0.2em] text-primary">ODO · SERVICE CHECK</p>
          <h1 className="mt-2 text-3xl leading-tight font-black sm:text-4xl">
            騎了多少、過了多久，
            <br />
            <span className="text-primary">下次保養一次算給你看</span>
          </h1>
          <p className="mt-3 text-muted-foreground">
            免登入，輸入目前里程與上次保養，依「里程或月數，先到者為準」算出各項目的下次保養時間。
          </p>
        </section>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-border bg-card p-4 shadow-lg sm:p-6"
          noValidate
        >
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-muted-foreground">車種</legend>
            <div className="grid grid-cols-2 gap-2">
              <VehicleButton
                active={form.vehicleType === "fuel"}
                onClick={() => update("vehicleType", "fuel")}
                icon={<Fuel className="size-5" aria-hidden />}
                label="燃油機車"
              />
              <VehicleButton
                active={form.vehicleType === "electric"}
                onClick={() => update("vehicleType", "electric")}
                icon={<Zap className="size-5" aria-hidden />}
                label="電動機車"
              />
            </div>
          </fieldset>

          <div className="mt-5">
            <label htmlFor="currentKm" className="text-sm font-medium text-muted-foreground">
              目前里程（公里）
            </label>
            <div className="mt-2 flex items-center gap-3 rounded-xl border-2 border-primary/60 bg-background px-4 py-3 focus-within:border-primary">
              <Gauge className="size-6 shrink-0 text-primary" aria-hidden />
              <input
                id="currentKm"
                inputMode="numeric"
                autoComplete="off"
                placeholder="12345"
                value={form.currentKm}
                onChange={(e) => update("currentKm", e.target.value)}
                className="font-gauge w-full min-w-0 bg-transparent text-4xl tracking-widest text-foreground outline-none placeholder:text-muted-foreground/40"
              />
              <span className="font-gauge text-lg text-muted-foreground">km</span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              id="lastKm"
              label="上次保養里程（公里）"
              inputMode="numeric"
              placeholder="11000"
              value={form.lastKm}
              onChange={(v) => update("lastKm", v)}
            />
            <Field
              id="lastDate"
              label="上次保養日期"
              type="date"
              max={todayString()}
              value={form.lastDate}
              onChange={(v) => update("lastDate", v)}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            不確定的話，可填新車領牌日期與 0 公里。
          </p>

          <details className="group mt-5 rounded-xl border border-border bg-background/40">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium">
              個別項目上次更換與間隔（選填）
              <ChevronDown
                className="size-4 transition-transform group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <div className="space-y-4 px-4 pb-4">
              <p className="text-xs text-muted-foreground">
                空白則沿用上方的上次保養資料與通用間隔。若車主手冊的間隔不同，請在這裡改成手冊數字。
              </p>
              {items.map((item) => {
                const o = form.overrides[item.id] ?? EMPTY_OVERRIDE;
                return (
                  <div key={item.id} className="rounded-lg border border-border p-3">
                    <p className="font-bold">{item.name}</p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <Field
                        id={`${item.id}-lastKm`}
                        label="上次更換里程"
                        inputMode="numeric"
                        placeholder={form.lastKm || "同上方"}
                        value={o.lastKm}
                        onChange={(v) => updateOverride(item.id, { lastKm: v })}
                        compact
                      />
                      <Field
                        id={`${item.id}-lastDate`}
                        label="上次更換日期"
                        type="date"
                        max={todayString()}
                        value={o.lastDate}
                        onChange={(v) => updateOverride(item.id, { lastDate: v })}
                        compact
                      />
                      <Field
                        id={`${item.id}-intervalKm`}
                        label="每隔（公里）"
                        inputMode="numeric"
                        placeholder={String(item.intervalKm)}
                        value={o.intervalKm}
                        onChange={(v) => updateOverride(item.id, { intervalKm: v })}
                        compact
                      />
                      <Field
                        id={`${item.id}-intervalMonths`}
                        label="每隔（月）"
                        inputMode="numeric"
                        placeholder={String(item.intervalMonths)}
                        value={o.intervalMonths}
                        onChange={(v) => updateOverride(item.id, { intervalMonths: v })}
                        compact
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </details>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-destructive/15 px-4 py-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary text-lg font-bold text-primary-foreground transition-transform active:scale-[0.98]"
          >
            <Wrench className="size-5" aria-hidden />
            開始試算
          </button>
        </form>

        <div ref={resultsRef} className="scroll-mt-4">
          {results && <Results results={results} form={form} />}
        </div>

        <section className="mt-12">
          <h2 className="text-xl font-bold">什麼時候用得到？</h2>
          <div className="mt-4 grid gap-3">
            <ScenarioCard
              icon={<Fuel className="size-5" aria-hidden />}
              title="在加油站等加油時"
              body="看一眼儀表板里程，順手輸入，馬上知道機油是不是該換了。"
            />
            <ScenarioCard
              icon={<Bike className="size-5" aria-hidden />}
              title="進機車行報價前"
              body="先知道哪些項目真的到期、哪些還能再騎，跟老闆討論時心裡有底。"
            />
            <ScenarioCard
              icon={<Receipt className="size-5" aria-hidden />}
              title="收到罰單或驗車通知時"
              body={
                <>
                  罰單與驗車資訊請至交通部公路局「監理服務網」官方查詢，本站不代查個資。
                  <a
                    href="https://www.mvdis.gov.tw/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
                  >
                    前往監理服務網
                    <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                </>
              }
            />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

/** 試算時改過的保養間隔，存進車庫時一併帶過去 */
function intervalsFromResults(
  results: ScheduleResult[],
  vehicleType: VehicleType,
): IntervalOverrides {
  const out: IntervalOverrides = {};
  for (const r of results) {
    const generic = GENERIC_ITEMS[vehicleType].find((i) => i.id === r.item.id);
    if (
      generic &&
      (generic.intervalKm !== r.item.intervalKm || generic.intervalMonths !== r.item.intervalMonths)
    ) {
      out[r.item.id] = { km: r.item.intervalKm, months: r.item.intervalMonths };
    }
  }
  return out;
}

function Results({ results, form }: { results: ScheduleResult[]; form: FormState }) {
  const { data, update } = useGarage();
  const navigate = useNavigate();
  const [saveError, setSaveError] = useState<string | null>(null);

  function saveToGarage() {
    setSaveError(null);
    const count = data.vehicles.length;
    const id = newId();
    try {
      const ok = update((d) =>
        setIntervals(
          addVehicle(
            d,
            {
              name: count === 0 ? "我的機車" : `我的機車 ${count + 1}`,
              vehicleType: form.vehicleType,
              currentKm: parseKm(form.currentKm),
              baseKm: parseKm(form.lastKm),
              baseDate: form.lastDate,
            },
            id,
            todayString(),
          ),
          id,
          intervalsFromResults(results, form.vehicleType),
        ),
      );
      if (!ok) {
        setSaveError("瀏覽器無法儲存資料，請確認不是無痕模式");
        return;
      }
      void navigate({ to: "/garage/$vehicleId", params: { vehicleId: id } });
    } catch (err) {
      setSaveError(err instanceof GarageInputError ? err.message : "儲存失敗，請稍後再試");
    }
  }

  return (
    <section className="mt-8" aria-live="polite">
      <h2 className="text-xl font-bold">試算結果</h2>
      <p className="mt-1 text-sm text-muted-foreground">{scheduleSummary(results)}</p>

      <div className="mt-4">
        <ScheduleList results={results} />
      </div>

      <button
        type="button"
        onClick={saveToGarage}
        className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary text-lg font-bold text-primary-foreground"
      >
        <Warehouse className="size-5" aria-hidden />
        存進我的車庫
      </button>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        存進車庫後，可以記錄每次保養、更新里程，管理多台車。
      </p>
      {saveError && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {saveError}
        </p>
      )}

      <CalendarButton
        className="mt-4"
        results={results}
        target={{ vehicleName: "我的機車", uidPrefix: "calc" }}
      />
      <p className="mt-2 text-center text-xs text-muted-foreground">
        下載行事曆檔，打開後即可加入 Google 或 Apple 行事曆，到期前 7 天與前一天會提醒你。
      </p>
    </section>
  );
}

function ScenarioCard({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 rounded-xl border border-border bg-card p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
        {icon}
      </span>
      <div>
        <p className="font-bold">{title}</p>
        <p className="mt-1 flex flex-col text-sm text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}
