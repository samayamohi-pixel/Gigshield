import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  className,
  children,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: "default" | "success" | "warning" | "primary";
  className?: string;
  children?: ReactNode;
}) {
  const tones = {
    default: "bg-card",
    primary: "bg-primary-soft",
    success: "bg-success-soft",
    warning: "bg-warning-soft",
  } as const;

  const iconTones = {
    default: "bg-secondary text-muted-foreground",
    primary: "bg-primary/10 text-primary",
    success: "bg-success/15 text-success",
    warning: "bg-warning/15 text-warning",
  } as const;

  return (
    <div
      className={cn(
        "rounded-3xl border border-border p-5 shadow-card transition-shadow hover:shadow-hover",
        tones[tone],
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {Icon ? (
          <span
            className={cn(
              "flex size-9 items-center justify-center rounded-xl",
              iconTones[tone],
            )}
          >
            <Icon className="size-[18px]" />
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
      {hint ? <div className="mt-1 text-xs text-muted-foreground">{hint}</div> : null}
      {children}
    </div>
  );
}