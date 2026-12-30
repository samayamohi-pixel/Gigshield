import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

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
  return (
    <div role="region" aria-label={ariaLabel} className="w-full">
      <div style={{ height }} className="w-full">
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
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={48}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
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
              formatter={(value: number) => [`₹${value.toLocaleString("en-IN")}`, "Earned"]}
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
      {/* Screen-reader table exposing every daily total */}
      <table className="sr-only">
        <caption>{ariaLabel}</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Earnings (INR)</th>
          </tr>
        </thead>
        <tbody>
          {data.map((point) => (
            <tr key={point.date ?? point.day}>
              <td>{point.fullLabel ?? point.day}</td>
              <td>₹{point.amount.toLocaleString("en-IN")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
