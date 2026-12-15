import type { InputHTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

export function VehicleButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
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

export function Field({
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
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "id">) {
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
