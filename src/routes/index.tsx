import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  BellRing,
  Bike,
  ChevronDown,
  ExternalLink,
  Fuel,
  Gauge,
  Receipt,
  Wrench,
  Zap,
} from "lucide-react";

import {
  GENERIC_ITEMS,
  ScheduleInputError,
  computeSchedule,
  todayString,
  type LastService,
  type MaintenanceItem,
  type MaintenanceItemId,
  type ScheduleResult,
  type VehicleType,
} from "@/lib/maintenance";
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

const STORAGE_KEY = "motor-calc-v1";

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
      const raw = localStorage.getItem(STORAGE_KEY);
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
        localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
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
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Wrench className="size-5" aria-hidden />
          </span>
          <span className="text-lg font-bold tracking-wide">機車保養提醒</span>
        </div>
      </header>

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
          {results && <Results results={results} />}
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

        <footer className="mt-12 border-t border-border pt-6 text-xs leading-relaxed text-muted-foreground">
          試算使用通用參考間隔，實際保養週期依車款、騎乘習慣與原廠車主手冊而定，結果僅供參考。輸入資料只存在你的瀏覽器中。
        </footer>
      </main>
    </div>
  );
}

function VehicleButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex h-14 items-center justify-center gap-2 rounded-xl border-2 text-base font-bold transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-background text-foreground hover:border-primary/50",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  compact,
  ...rest
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  compact?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "id">) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className={cn("font-medium text-muted-foreground", compact ? "text-xs" : "text-sm")}
      >
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "mt-1 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-foreground outline-none [color-scheme:dark] focus:border-primary",
          compact ? "h-10 text-sm" : "font-gauge h-12 text-lg",
        )}
        {...rest}
      />
    </div>
  );
}

const STATUS_STYLE = {
  overdue: {
    label: "已到期",
    badge: "bg-destructive text-destructive-foreground",
    bar: "bg-destructive",
  },
  soon: { label: "快到了", badge: "bg-warning text-primary-foreground", bar: "bg-warning" },
  ok: { label: "正常", badge: "bg-success/20 text-success", bar: "bg-success" },
} as const;

function Results({ results }: { results: ScheduleResult[] }) {
  const overdue = results.filter((r) => r.status === "overdue").length;
  const soon = results.filter((r) => r.status === "soon").length;

  return (
    <section className="mt-8" aria-live="polite">
      <h2 className="text-xl font-bold">試算結果</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {overdue > 0 || soon > 0
          ? `${overdue} 項已到期、${soon} 項快到了，依急迫程度排序。`
          : "目前各項目都還在保養週期內。"}
      </p>

      <ul className="mt-4 space-y-3">
        {results.map((r) => {
          const style = STATUS_STYLE[r.status];
          const pct = Math.min(r.progress, 1) * 100;
          return (
            <li key={r.item.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-lg font-bold">{r.item.name}</p>
                <span className={cn("rounded-full px-3 py-1 text-xs font-bold", style.badge)}>
                  {style.label}
                </span>
              </div>

              <div
                className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(pct)}
                aria-label={`${r.item.name}週期已使用 ${Math.round(r.progress * 100)}%`}
              >
                <div
                  className={cn("h-full rounded-full", style.bar)}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-muted-foreground">下次里程</dt>
                  <dd className="font-gauge text-xl">{nf.format(r.dueKm)} km</dd>
                  <dd
                    className={cn(
                      "text-xs",
                      r.kmLeft <= 0 ? "text-destructive" : "text-muted-foreground",
                    )}
                  >
                    {r.kmLeft > 0
                      ? `還剩 ${nf.format(r.kmLeft)} km`
                      : r.kmLeft === 0
                        ? "剛好到達"
                        : `已超過 ${nf.format(-r.kmLeft)} km`}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">下次日期</dt>
                  <dd className="font-gauge text-xl">{r.dueDate.replace(/-/g, "/")}</dd>
                  <dd
                    className={cn(
                      "text-xs",
                      r.daysLeft <= 0 ? "text-destructive" : "text-muted-foreground",
                    )}
                  >
                    {r.daysLeft > 0
                      ? `還剩 ${r.daysLeft} 天`
                      : r.daysLeft === 0
                        ? "就是今天"
                        : `已超過 ${-r.daysLeft} 天`}
                  </dd>
                </div>
              </dl>
              <p className="mt-2 text-xs text-muted-foreground">
                目前以{r.triggeredBy === "km" ? "里程" : "時間"}較接近到期（每{" "}
                {nf.format(r.item.intervalKm)} km 或 {r.item.intervalMonths} 個月，先到者為準）
              </p>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        disabled
        className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-xl border-2 border-primary/40 text-base font-bold text-primary/70"
      >
        <BellRing className="size-5" aria-hidden />
        登記到期提醒（即將推出）
      </button>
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
