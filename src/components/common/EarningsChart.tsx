import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLanguage } from "@/lib/i18n";

export type DailyChartPoint = {
  date?: string;
  day: string;
  fullLabel?: string;
  amount: number;
};

export function EarningsChart({
  data,
  height = 220,
  ariaLabel = "Daily earnings chart",
}: {
  data: DailyChartPoint[];
  height?: number;
  ariaLabel?: string;
}) {
  const { t } = useLanguage();
  const [showTable, setShowTable] = useState(false);

  return (
    <div role="region" aria-label={ariaLabel} className="w-full space-y-2">
      <div className="w-full overflow-x-auto">
        <div style={{ height }} className="min-w-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="earnFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
              <XAxis
                dataKey="day"
                tickLine={false}
                axisLine={false}
                interval={0}
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={44}
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                tickFormatter={(v: number) => `₹${v}`}
              />
              <Tooltip
                cursor={{ stroke: "var(--border)" }}
                contentStyle={{
                  borderRadius: 14,
                  border: "1px solid var(--border)",
                  boxShadow: "var(--shadow-card)",
                  fontSize: 13,
                }}
                labelFormatter={(_label, payload) => {
                  const first = payload?.[0]?.payload as DailyChartPoint | undefined;
                  return first?.fullLabel ?? String(_label ?? "");
                }}
                formatter={(value: number) => [
                  `₹${value.toLocaleString("en-IN")}`,
                  t("chart.earned"),
                ]}
              />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="var(--primary)"
                strokeWidth={2.5}
                fill="url(#earnFill)"
                dot={{ r: 3.5, fill: "var(--primary)", strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          aria-expanded={showTable}
          className="text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {showTable ? t("chart.hideTable") : t("chart.showTable")}
        </button>
      </div>

      {/* Accessible daily values table (always available to screen readers, toggleable visibly for keyboard/touch users) */}
      <div className={showTable ? "overflow-x-auto rounded-xl border border-border" : "sr-only"}>
        <table className="w-full text-left text-xs">
          <caption className="sr-only">{ariaLabel}</caption>
          <thead className="border-b border-border bg-secondary text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">
                {t("chart.date")}
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                {t("chart.earnings")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((point) => (
              <tr key={point.date ?? point.day}>
                <td className="px-3 py-1.5">{point.fullLabel ?? point.day}</td>
                <td className="px-3 py-1.5 text-right font-semibold">
                  ₹{point.amount.toLocaleString("en-IN")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
