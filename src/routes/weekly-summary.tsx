import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { RefreshCw, Sparkles } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { SectionCard } from "@/components/common/SectionCard";
import { StatCard } from "@/components/common/StatCard";
import { EarningsChart } from "@/components/common/EarningsChart";
import { RichText } from "@/components/common/RichText";
import { Button } from "@/components/ui/button";
import { computeStatsLocal, fetchJobs, type WeeklyStats } from "@/lib/api";
import { generateWeeklyInsights } from "@/lib/ai";
import { formatINR, type CommunityBenchmark, type GigJob } from "@/lib/mock-data";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/weekly-summary")({
  head: () => ({
    meta: [{ title: "Weekly Summary — GigShield" }],
  }),
  component: WeeklySummaryPage,
});

function WeeklySummaryPage() {
  const { t, language } = useLanguage();
  const [jobs, setJobs] = useState<GigJob[]>([]);
  const [benchmarks, setBenchmarks] = useState<CommunityBenchmark[]>([]);
  const [stats, setStats] = useState<WeeklyStats>({
    totalEarnings: 0,
    currentWeekEarnings: 0,
    previousWeekEarnings: 0,
    weekOverWeekPct: null,
    totalHoursWorked: 0,
    totalJobs: 0,
    underpaidJobs: 0,
    totalShortfall: 0,
    nightUnderpaid: 0,
    avgHourlyRate: 0,
    platformBreakdown: {},
    weeklyEarnings: [],
  });
  const [insight, setInsight] = useState("Generating summary...");
  const [loading, setLoading] = useState(false);

  const runInsights = async (loadedJobs: GigJob[], computed: WeeklyStats) => {
    setLoading(true);
    try {
      const res = await generateWeeklyInsights(loadedJobs, computed, language);
      setInsight(res.text);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs().then(({ jobs: loadedJobs, benchmarks: loadedBenchmarks }) => {
      const computed = computeStatsLocal(loadedJobs);
      setJobs(loadedJobs);
      setBenchmarks(loadedBenchmarks);
      setStats(computed);
      runInsights(loadedJobs, computed);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  const underpaymentRate =
    stats.totalJobs > 0 ? Math.round((stats.underpaidJobs / stats.totalJobs) * 100) : 0;

  return (
    <AppShell
      title={t("weekly.title")}
      subtitle={t("weekly.subtitle")}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Last 7 Days"
            value={formatINR(stats.currentWeekEarnings || stats.totalEarnings)}
            hint={
              stats.weekOverWeekPct !== null
                ? `${stats.weekOverWeekPct >= 0 ? "↑" : "↓"} ${Math.abs(stats.weekOverWeekPct)}% vs prior week (${formatINR(stats.previousWeekEarnings)})`
                : `All-time: ${formatINR(stats.totalEarnings)}`
            }
            tone={stats.weekOverWeekPct !== null && stats.weekOverWeekPct < 0 ? "warning" : "primary"}
          />
          <StatCard label="Avg Hourly Rate" value={`${formatINR(stats.avgHourlyRate)}/hr`} />
          <StatCard
            label="Underpayment Rate"
            value={`${underpaymentRate}%`}
            hint={`${stats.underpaidJobs} of ${stats.totalJobs} jobs`}
            tone={underpaymentRate > 0 ? "warning" : "success"}
          />
          <StatCard
            label="Estimated Shortfall"
            value={formatINR(stats.totalShortfall)}
            hint={`${stats.nightUnderpaid} on night shifts`}
            tone={stats.totalShortfall > 0 ? "warning" : "default"}
          />
        </div>

        <SectionCard
          title="AI Weekly Insight"
          className="border-primary/20 bg-primary-soft/60"
          action={
            <Button
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => runInsights(jobs, stats)}
              className="rounded-xl bg-card"
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
          }
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Sparkles className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <RichText text={insight} />
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Daily Earnings Chart">
          <EarningsChart data={stats.weeklyEarnings} height={260} />
        </SectionCard>

        <SectionCard title="Crowdsourced Benchmark Comparison">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Gig Type</th>
                  <th className="py-2 pr-4">Baseline</th>
                  <th className="py-2 pr-4">Community Avg</th>
                  <th className="py-2">Samples</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {benchmarks.map((b) => (
                  <tr key={b.gig_type}>
                    <td className="py-2.5 pr-4 font-medium">{b.gig_type}</td>
                    <td className="py-2.5 pr-4 text-muted-foreground">
                      ₹{b.seed_rate}/{b.unit === "per_km" ? "km" : "hr"}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold text-primary">
                      ₹{b.average_rate}/{b.unit === "per_km" ? "km" : "hr"}
                    </td>
                    <td className="py-2.5 text-muted-foreground">{b.sample_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>
    </AppShell>
  );
}
