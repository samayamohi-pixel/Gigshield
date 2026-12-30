import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { RefreshCw, Sparkles } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { SectionCard } from "@/components/common/SectionCard";
import { StatCard } from "@/components/common/StatCard";
import { EarningsChart } from "@/components/common/EarningsChart";
import { RichText } from "@/components/common/RichText";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { computeStatsLocal, fetchJobs, getLocaleForLanguage, type WeeklyStats } from "@/lib/api";
import { generateWeeklyInsights } from "@/lib/ai";
import { formatINR, type CommunityBenchmark, type GigJob } from "@/lib/mock-data";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/weekly-summary")({
  head: () => ({
    meta: [{ title: "Weekly Summary — GigShield" }],
  }),
  component: WeeklySummaryPage,
});

const EMPTY_BUCKET = {
  totalEarnings: 0,
  totalHoursWorked: 0,
  totalJobs: 0,
  underpaidJobs: 0,
  totalShortfall: 0,
  nightUnderpaid: 0,
  avgHourlyRate: 0,
  platformBreakdown: {},
};

function WeeklySummaryPage() {
  const { t, language } = useLanguage();
  const [jobs, setJobs] = useState<GigJob[]>([]);
  const [benchmarks, setBenchmarks] = useState<CommunityBenchmark[]>([]);
  const [stats, setStats] = useState<WeeklyStats>({
    periodLabel: t("common.last7Days"),
    previousPeriodLabel: "",
    ...EMPTY_BUCKET,
    currentWeekEarnings: 0,
    previousWeekEarnings: 0,
    weekOverWeekPct: null,
    weeklyEarnings: [],
    weeklyJobs: [],
    allTime: EMPTY_BUCKET,
  });
  const [range, setRange] = useState<"weekly" | "all">("weekly");
  const [insight, setInsight] = useState("");
  const [provider, setProvider] = useState("");
  const [loading, setLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(true);
  const reqIdRef = useRef(0);

  const runInsights = async (_loadedJobs: GigJob[], computed: WeeklyStats, lang: string) => {
    const myId = ++reqIdRef.current;
    setLoading(true);
    setInsight("");
    setProvider("");
    try {
      const res = await generateWeeklyInsights(computed.weeklyJobs, computed, lang);
      if (myId !== reqIdRef.current) return;
      setInsight(res.text);
      setProvider(res.provider);
    } finally {
      if (myId === reqIdRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const myId = ++reqIdRef.current;
    setLoading(true);
    setInsight("");
    setProvider("");
    fetchJobs().then(({ jobs: loadedJobs, benchmarks: loadedBenchmarks }) => {
      if (!active || myId !== reqIdRef.current) return;
      const computed = computeStatsLocal(loadedJobs, new Date(), getLocaleForLanguage(language));
      setJobs(loadedJobs);
      setBenchmarks(loadedBenchmarks);
      setStats(computed);
      setDataLoading(false);
      runInsights(loadedJobs, computed, language);
    });
    return () => {
      active = false;
    };
  }, [language]);

  const activeBucket = range === "weekly" ? stats : stats.allTime;
  const underpaymentRate =
    activeBucket.totalJobs > 0
      ? Math.round((activeBucket.underpaidJobs / activeBucket.totalJobs) * 100)
      : 0;

  return (
    <AppShell title={t("weekly.title")} subtitle={t("weekly.subtitle")}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={range === "weekly" ? "default" : "outline"}
            onClick={() => setRange("weekly")}
            className="rounded-full"
          >
            {dataLoading
              ? t("common.last7Days")
              : `${t("common.last7Days")} (${stats.periodLabel})`}
          </Button>
          <Button
            size="sm"
            variant={range === "all" ? "default" : "outline"}
            onClick={() => setRange("all")}
            className="rounded-full"
          >
            {dataLoading
              ? t("common.allTime")
              : t("weekly.allTimeJobs").replace("{count}", String(stats.allTime.totalJobs))}
          </Button>
        </div>

        {dataLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true" aria-label={t("common.dataLoading")}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-3xl border border-border bg-card p-5 shadow-card" />
            ))}
          </div>
        ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label={range === "weekly" ? t("common.last7Days") : t("common.allTime")}
            value={formatINR(activeBucket.totalEarnings)}
            hint={
              range === "weekly" && stats.weekOverWeekPct !== null
                ? `${stats.weekOverWeekPct >= 0 ? "↑" : "↓"} ${Math.abs(stats.weekOverWeekPct)}% vs ${stats.previousPeriodLabel} (${formatINR(stats.previousWeekEarnings)})`
                : t("weekly.allTimeJobs").replace("{count}", String(stats.allTime.totalJobs))
            }
            tone={
              range === "weekly" && stats.weekOverWeekPct !== null && stats.weekOverWeekPct < 0
                ? "warning"
                : "primary"
            }
          />
          <StatCard
            label={t("weekly.avgHourly")}
            value={`${formatINR(activeBucket.avgHourlyRate)}/hr`}
          />
          <StatCard
            label={t("weekly.underpayRate")}
            value={`${underpaymentRate}%`}
            hint={`${activeBucket.underpaidJobs} / ${activeBucket.totalJobs}`}
            tone={underpaymentRate > 0 ? "warning" : "success"}
          />
          <StatCard
            label={t("weekly.estShortfall")}
            value={formatINR(activeBucket.totalShortfall)}
            hint={t("weekly.nightCount").replace("{count}", String(activeBucket.nightUnderpaid))}
            tone={activeBucket.totalShortfall > 0 ? "warning" : "default"}
          />
        </div>
        )}

        <SectionCard
          title={t("dash.aiInsight")}
          description={stats.periodLabel}
          className="border-primary/20 bg-primary-soft/60"
          action={
            <div className="flex items-center gap-2">
              {provider ? (
                <Badge
                  variant={provider === "groq" ? "secondary" : "outline"}
                  className="rounded-full text-[11px]"
                >
                  {provider === "groq" ? t("common.aiGenerated") : t("common.dataSummary")}
                </Badge>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                disabled={loading || dataLoading}
                onClick={() => runInsights(jobs, stats, language)}
                className="rounded-xl bg-card"
              >
                <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
                {insight ? t("common.regenerate") : t("common.retry")}
              </Button>
            </div>
          }
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Sparkles className="size-5" />
            </span>
            <div className="min-w-0 flex-1" aria-live="polite">
              {loading ? (
                <p className="text-sm text-muted-foreground">{t("dash.generatingInsight")}</p>
              ) : (
                <RichText text={insight} />
              )}
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title={t("dash.chartTitle")}
          description={dataLoading ? t("common.dataLoading") : stats.periodLabel}
        >
          {dataLoading ? (
            <div className="h-[260px] w-full animate-pulse rounded-2xl bg-secondary" />
          ) : (
            <EarningsChart
              data={stats.weeklyEarnings}
              height={260}
              ariaLabel={`${t("dash.chartTitle")} (${stats.periodLabel})`}
            />
          )}
        </SectionCard>

        <SectionCard
          title={t("history.benchmarkTitle")}
          description={`${t("bench.disclaimer")} ${t("bench.aggregationNote")}`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">{t("bench.gigType")}</th>
                  <th className="py-2 pr-4">{t("bench.seedBaseline")}</th>
                  <th className="py-2 pr-4">{t("bench.yourAvg")}</th>
                  <th className="py-2">{t("bench.yourSamples")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {benchmarks.map((b) => (
                  <tr key={b.gig_type}>
                    <td className="py-2.5 pr-4 font-medium">{t(`gig.${b.gig_type}`, b.gig_type)}</td>
                    <td className="py-2.5 pr-4 text-muted-foreground">
                      ₹{b.seed_rate}/{b.unit === "per_km" ? "km" : "hr"}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold text-primary">
                      {b.logged_average_rate != null
                        ? `₹${b.logged_average_rate}/${b.unit === "per_km" ? "km" : "hr"}`
                        : t("bench.noSamples")}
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
