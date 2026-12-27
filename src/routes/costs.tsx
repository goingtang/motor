import { Link, createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Fuel, Zap } from "lucide-react";
import { useEffect, useState } from "react";

import { Field, VehicleButton } from "@/components/form-fields";
import { SiteShell } from "@/components/site-layout";
import {
  CostInputError,
  fuelEconomy,
  maintenancePerMonthFromRecords,
  monthlyCost,
} from "@/lib/costs";
import { recordsOf } from "@/lib/garage";
import { useGarage } from "@/lib/garage-store";
import { todayString } from "@/lib/maintenance";
import { COSTS_STORAGE_KEY } from "@/lib/storage-keys";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/costs")({
  head: () => ({
    meta: [
      { title: "養車成本試算｜油耗與每月花費｜機車保養提醒" },
      {
        name: "description",
        content:
          "輸入加油量與里程算出油耗，再加上保險、保養與其他費用，估算你的機車每月與每公里成本。",
      },
    ],
  }),
  component: CostsPage,
});

type Energy = "fuel" | "electric-km" | "electric-flat";

interface CostForm {
  energy: Energy;
  monthlyKm: string;
  kmPerLiter: string;
  pricePerLiter: string;
  kmPerKwh: string;
  pricePerKwh: string;
  flatPerMonth: string;
  insurancePerYear: string;
  taxesPerYear: string;
  maintenancePerMonth: string;
  otherPerMonth: string;
}

const EMPTY: CostForm = {
  energy: "fuel",
  monthlyKm: "",
  kmPerLiter: "",
  pricePerLiter: "",
  kmPerKwh: "",
  pricePerKwh: "",
  flatPerMonth: "",
  insurancePerYear: "",
  taxesPerYear: "",
  maintenancePerMonth: "",
  otherPerMonth: "",
};

const nf = new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 2 });

function num(v: string): number {
  const t = v.replace(/,/g, "").trim();
  return t === "" ? 0 : Number(t);
}

function CostsPage() {
  const [form, setForm] = useState<CostForm>(EMPTY);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(COSTS_STORAGE_KEY);
      if (raw) setForm({ ...EMPTY, ...(JSON.parse(raw) as Partial<CostForm>) });
    } catch {
      // 忽略壞掉的暫存
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(COSTS_STORAGE_KEY, JSON.stringify(form));
    } catch {
      // 無法儲存時不影響試算
    }
  }, [form, loaded]);

  const set = (key: keyof CostForm) => (v: string) => setForm((f) => ({ ...f, [key]: v }));

  const requiredMissing =
    form.monthlyKm.trim() === "" ||
    (form.energy === "fuel" &&
      (form.kmPerLiter.trim() === "" || form.pricePerLiter.trim() === "")) ||
    (form.energy === "electric-km" &&
      (form.kmPerKwh.trim() === "" || form.pricePerKwh.trim() === "")) ||
    (form.energy === "electric-flat" && form.flatPerMonth.trim() === "");

  let result: ReturnType<typeof monthlyCost> | null = null;
  let error: string | null = null;
  if (!requiredMissing) {
    try {
      result = monthlyCost({
        monthlyKm: num(form.monthlyKm),
        energy:
          form.energy === "fuel"
            ? {
                kind: "fuel",
                kmPerLiter: num(form.kmPerLiter),
                pricePerLiter: num(form.pricePerLiter),
              }
            : form.energy === "electric-km"
              ? {
                  kind: "electric-km",
                  kmPerKwh: num(form.kmPerKwh),
                  pricePerKwh: num(form.pricePerKwh),
                }
              : { kind: "electric-flat", perMonth: num(form.flatPerMonth) },
        insurancePerYear: num(form.insurancePerYear),
        taxesPerYear: num(form.taxesPerYear),
        maintenancePerMonth: num(form.maintenancePerMonth),
        otherPerMonth: num(form.otherPerMonth),
      });
    } catch (err) {
      error = err instanceof CostInputError ? err.message : "請檢查輸入內容";
    }
  }

  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl px-4 pt-6">
        <h1 className="text-3xl font-black">養車成本試算</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          填入你自己的油價、保險與保養花費，算出每個月大概要花多少、每公里多少錢。所有金額都由你輸入，本站不提供價格資料。
        </p>

        <div className="mt-6 grid grid-cols-3 gap-2">
          <VehicleButton
            active={form.energy === "fuel"}
            onClick={() => set("energy")("fuel")}
            icon={<Fuel className="size-5" aria-hidden />}
            label="燃油"
          />
          <VehicleButton
            active={form.energy === "electric-km"}
            onClick={() => set("energy")("electric-km")}
            icon={<Zap className="size-5" aria-hidden />}
            label="電動・計度"
          />
          <VehicleButton
            active={form.energy === "electric-flat"}
            onClick={() => set("energy")("electric-flat")}
            icon={<Zap className="size-5" aria-hidden />}
            label="電動・月費"
          />
        </div>

        <section className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-4">
          <h2 className="font-bold">騎乘與能源</h2>
          <Field
            id="c-monthly-km"
            label="每月大約騎幾公里"
            inputMode="numeric"
            placeholder="例如 600"
            value={form.monthlyKm}
            onChange={set("monthlyKm")}
          />
          {form.energy === "fuel" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field
                  id="c-kml"
                  label="油耗（公里／公升）"
                  inputMode="decimal"
                  value={form.kmPerLiter}
                  onChange={set("kmPerLiter")}
                />
                <Field
                  id="c-price"
                  label="油價（元／公升）"
                  inputMode="decimal"
                  value={form.pricePerLiter}
                  onChange={set("pricePerLiter")}
                />
              </div>
              <FuelEconomyHelper onUse={(v) => set("kmPerLiter")(v)} />
              <p className="text-xs text-muted-foreground">
                目前油價請查：
                <OutLink href="https://www.cpc.com.tw/">台灣中油</OutLink>、
                <OutLink href="https://www.fpcc.com.tw/">台塑石化</OutLink>
              </p>
            </>
          )}
          {form.energy === "electric-km" && (
            <div className="grid grid-cols-2 gap-3">
              <Field
                id="c-kmkwh"
                label="每度電可跑（公里）"
                inputMode="decimal"
                value={form.kmPerKwh}
                onChange={set("kmPerKwh")}
              />
              <Field
                id="c-kwh-price"
                label="電價（元／度）"
                inputMode="decimal"
                value={form.pricePerKwh}
                onChange={set("pricePerKwh")}
              />
            </div>
          )}
          {form.energy === "electric-flat" && (
            <Field
              id="c-flat"
              label="電池租賃或充電方案月費（元）"
              inputMode="numeric"
              value={form.flatPerMonth}
              onChange={set("flatPerMonth")}
            />
          )}
        </section>

        <section className="mt-4 space-y-4 rounded-2xl border border-border bg-card p-4">
          <h2 className="font-bold">固定與其他費用（選填）</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field
              id="c-ins"
              label="保險（元／年）"
              inputMode="numeric"
              placeholder="依保單填寫"
              value={form.insurancePerYear}
              onChange={set("insurancePerYear")}
            />
            <Field
              id="c-tax"
              label="稅費（元／年）"
              inputMode="numeric"
              placeholder="依繳費通知"
              value={form.taxesPerYear}
              onChange={set("taxesPerYear")}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field
              id="c-maint"
              label="保養（元／月）"
              inputMode="numeric"
              value={form.maintenancePerMonth}
              onChange={set("maintenancePerMonth")}
            />
            <Field
              id="c-other"
              label="停車等其他（元／月）"
              inputMode="numeric"
              value={form.otherPerMonth}
              onChange={set("otherPerMonth")}
            />
          </div>
          <GarageMaintenance onUse={(v) => set("maintenancePerMonth")(v)} />
          <p className="text-xs text-muted-foreground">
            保險包含強制險與你另外加保的任意險；稅費包含牌照稅、燃料費等，實際金額以保單與繳費通知為準。
          </p>
        </section>

        <section className="mt-6" aria-live="polite">
          {requiredMissing && (
            <p className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
              填入每月里程與能源費用後，這裡會顯示試算結果。
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-destructive/15 px-4 py-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          {result && (
            <div className="rounded-2xl border-2 border-primary bg-card p-5">
              <p className="text-sm text-muted-foreground">每月大約</p>
              <p className="font-gauge text-5xl text-primary">NT$ {nf.format(result.total)}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {result.perKm !== null
                  ? `每公里約 NT$ ${nf2.format(result.perKm)}・一年約 NT$ ${nf.format(result.total * 12)}`
                  : `一年約 NT$ ${nf.format(result.total * 12)}`}
              </p>
              <dl className="mt-4 space-y-2 text-sm">
                <CostRow
                  label={form.energy === "fuel" ? "油錢" : "電費／電池"}
                  value={result.energy}
                  total={result.total}
                />
                <CostRow label="保險" value={result.insurance} total={result.total} />
                <CostRow label="稅費" value={result.taxes} total={result.total} />
                <CostRow label="保養" value={result.maintenance} total={result.total} />
                <CostRow label="其他" value={result.other} total={result.total} />
              </dl>
              <p className="mt-4 text-xs text-muted-foreground">
                試算結果依你輸入的數字計算，僅供參考。
              </p>
            </div>
          )}
        </section>

        <p className="mt-8 text-sm">
          想知道什麼時候該保養？回到{" "}
          <Link to="/" className="font-bold text-primary underline-offset-2 hover:underline">
            保養試算
          </Link>
          。
        </p>
      </main>
    </SiteShell>
  );
}

function CostRow({ label, value, total }: { label: string; value: number; total: number }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between">
        <dt className="text-muted-foreground">{label}</dt>
        <dd className="font-gauge">NT$ {nf.format(value)}</dd>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function OutLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-0.5 text-primary underline-offset-2 hover:underline"
    >
      {children}
      <ExternalLink className="size-3" aria-hidden />
    </a>
  );
}

/** 加滿油時記下里程與加油量，算出油耗 */
function FuelEconomyHelper({ onUse }: { onUse: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [km, setKm] = useState("");
  const [liters, setLiters] = useState("");
  let value: number | null = null;
  let err: string | null = null;
  if (km.trim() !== "" && liters.trim() !== "") {
    try {
      value = fuelEconomy(num(km), num(liters));
    } catch (e) {
      err = e instanceof CostInputError ? e.message : "請檢查輸入內容";
    }
  }
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm font-bold text-primary underline-offset-2 hover:underline"
      >
        不知道油耗？用加油紀錄算
      </button>
    );
  }
  return (
    <div className="rounded-xl bg-muted/50 p-3">
      <p className="text-xs text-muted-foreground">
        連續兩次都加滿：記下兩次之間騎的里程，以及第二次加了多少公升。
      </p>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <Field
          id="fe-km"
          label="兩次加油間的里程"
          inputMode="decimal"
          value={km}
          onChange={setKm}
          compact
        />
        <Field
          id="fe-l"
          label="加油量（公升）"
          inputMode="decimal"
          value={liters}
          onChange={setLiters}
          compact
        />
      </div>
      {err && <p className="mt-2 text-sm text-destructive">{err}</p>}
      {value !== null && (
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-sm">
            油耗約 <span className="font-gauge text-lg text-primary">{nf1.format(value)}</span> km/L
          </p>
          <button
            type="button"
            onClick={() => {
              onUse(String(Math.round(value * 10) / 10));
              setOpen(false);
            }}
            className="rounded-lg bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground"
          >
            帶入
          </button>
        </div>
      )}
    </div>
  );
}

/** 從車庫的保養紀錄算出每月平均保養費 */
function GarageMaintenance({ onUse }: { onUse: (v: string) => void }) {
  const { data, ready } = useGarage();
  const [vehicleId, setVehicleId] = useState("");
  if (!ready || data.vehicles.length === 0) return null;
  const vehicle = data.vehicles.find((v) => v.id === vehicleId) ?? data.vehicles[0]!;
  const avg = maintenancePerMonthFromRecords(recordsOf(data, vehicle.id), todayString());
  return (
    <div className="rounded-xl bg-muted/50 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground">從車庫帶入</span>
        {data.vehicles.length > 1 ? (
          <select
            aria-label="選擇車輛"
            value={vehicle.id}
            onChange={(e) => setVehicleId(e.target.value)}
            className="rounded-lg border border-input bg-background px-2 py-1"
          >
            {data.vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="font-bold">{vehicle.name}</span>
        )}
      </div>
      {avg ? (
        <div className="mt-2 flex items-center justify-between gap-2">
          <p>
            {avg.count} 筆有金額的紀錄，平均每月約{" "}
            <span className="font-gauge text-primary">NT$ {nf.format(avg.perMonth)}</span>
          </p>
          <button
            type="button"
            onClick={() => onUse(String(Math.round(avg.perMonth)))}
            className={cn(
              "shrink-0 rounded-lg bg-primary px-3 py-1.5 font-bold text-primary-foreground",
            )}
          >
            帶入
          </button>
        </div>
      ) : (
        <p className="mt-2 text-muted-foreground">這台車還沒有填金額的保養紀錄。</p>
      )}
    </div>
  );
}
