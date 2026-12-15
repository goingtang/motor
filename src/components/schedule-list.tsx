import type { ScheduleResult } from "@/lib/maintenance";
import { cn } from "@/lib/utils";

const nf = new Intl.NumberFormat("zh-TW");

const STATUS_STYLE = {
  overdue: {
    label: "已到期",
    badge: "bg-destructive text-destructive-foreground",
    bar: "bg-destructive",
  },
  soon: { label: "快到了", badge: "bg-warning text-primary-foreground", bar: "bg-warning" },
  ok: { label: "正常", badge: "bg-success/20 text-success", bar: "bg-success" },
} as const;

export function ScheduleList({ results }: { results: ScheduleResult[] }) {
  return (
    <ul className="space-y-3">
      {results.map((r) => (
        <ScheduleCard key={r.item.id} r={r} />
      ))}
    </ul>
  );
}

function ScheduleCard({ r }: { r: ScheduleResult }) {
  const style = STATUS_STYLE[r.status];
  const pct = Math.min(r.progress, 1) * 100;
  return (
    <li className="rounded-xl border border-border bg-card p-4">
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
        <div className={cn("h-full rounded-full", style.bar)} style={{ width: `${pct}%` }} />
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-muted-foreground">下次里程</dt>
          <dd className="font-gauge text-xl">{nf.format(r.dueKm)} km</dd>
          <dd
            className={cn("text-xs", r.kmLeft <= 0 ? "text-destructive" : "text-muted-foreground")}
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
}
