import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Clock,
  FileWarning,
  HeartPulse,
  IndianRupee,
  PlusCircle,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Wallet,
} from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { StatCard } from "@/components/common/StatCard";
import { SectionCard } from "@/components/common/SectionCard";
import { EarningsChart } from "@/components/common/EarningsChart";
import { RichText } from "@/components/common/RichText";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  computeDailyFatigueLocal,
  computeStatsLocal,
  fetchJobs,
  fetchSavings,
  getLocaleForLanguage,
  isSampleJob,
  type DailyFatigueResult,
  type WeeklyStats,
} from "@/lib/api";
import { generateWeeklyInsights, getFatigueCheckIn } from "@/lib/ai";
import {
  formatINR,
  platforms,
  savings as defaultSavings,
  type GigJob,
  type SavingsGoal,
} from "@/lib/mock-data";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [{ title: "Dashboard — GigShield" }],
  }),
  component: DashboardPage,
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

function DashboardPage() {
  const { t, language } = useLanguage();
  const [jobs, setJobs] = useState<GigJob[]>([]);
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
  const [savingsGoal, setSavingsGoal] = useState<SavingsGoal>(defaultSavings);
  const [fatigue, setFatigue] = useState<DailyFatigueResult | null>(null);
  const [fatigueNote, setFatigueNote] = useState<string>("");
  const [insightText, setInsightText] = useState<string>("");
  const [insightProvider, setInsightProvider] = useState<string>("");
  const [insightLoading, setInsightLoading] = useState<boolean>(true);
  const [dataLoading, setDataLoading] = useState<boolean>(true);
  const [source, setSource] = useState<"backend" | "local">("local");
  const reqIdRef = useRef(0);

  const loadInsights = async (loadedJobs: GigJob[], computed: WeeklyStats, lang: string) => {
    const myId = ++reqIdRef.current;
    setInsightLoading(true);
    setInsightProvider("");
    setInsightText("");
    try {
      const res = await generateWeeklyInsights(computed.weeklyJobs, computed, lang);
      if (myId !== reqIdRef.current) return;
      setInsightText(res.text);
      setInsightProvider(res.provider);
    } finally {
      if (myId === reqIdRef.current) setInsightLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const myId = ++reqIdRef.current;
    setInsightLoading(true);
    setInsightText("");
    setInsightProvider("");
    setFatigueNote("");

    async function load() {
      const [{ jobs: loadedJobs, source: loadedSource }, savedGoal] = await Promise.all([
        fetchJobs(),
        fetchSavings(),
      ]);
      if (!active || myId !== reqIdRef.current) return;
      setJobs(loadedJobs);
      setSource(loadedSource);
      setSavingsGoal(savedGoal);

      const computed = computeStatsLocal(loadedJobs, new Date(), getLocaleForLanguage(language));
      setStats(computed);

      const daily = computeDailyFatigueLocal(loadedJobs);
      setFatigue(daily);
      setDataLoading(false);

      const [insightRes, checkInRes] = await Promise.all([
        generateWeeklyInsights(computed.weeklyJobs, computed, language),
        daily.isFatigued
          ? getFatigueCheckIn(daily.hoursWorked, language)
          : Promise.resolve({ text: "", provider: "" }),
      ]);
      if (!active || myId !== reqIdRef.current) return;
      setInsightText(insightRes.text);
      setInsightProvider(insightRes.provider);
      setInsightLoading(false);
      setFatigueNote(checkInRes.text);
    }
    load();
    return () => {
      active = false;
    };
  }, [language]);

  const savingsPct =
    savingsGoal.goal_amount > 0
      ? Math.min(100, Math.round((savingsGoal.current_saved / savingsGoal.goal_amount) * 100))
      : 0;

  const platformEntries = Object.entries(stats.platformBreakdown).sort((a, b) => b[1] - a[1]);
  const maxPlatformVal = platformEntries[0]?.[1] ?? 1;
  const recentPreview = stats.weeklyJobs.slice(0, 5);
  const showingText = t("dash.showingJobs")
    .replace("{shown}", String(recentPreview.length))
    .replace("{total}", String(stats.weeklyJobs.length));

  return (
    <AppShell title={t("dash.title")} subtitle={t("dash.subtitle")}>
      <div className="space-y-6">
        {/* Quick actions */}
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild className="h-11 rounded-xl">
            <Link to="/add-work">
              <PlusCircle className="size-4" /> {t("dash.quickAdd")}
            </Link>
          </Button>
          <Button asChild variant="destructive" className="h-11 rounded-xl">
            <Link to="/unsafe-report">
              <ShieldAlert className="size-4" /> {t("dash.quickUnsafe")}
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-11 rounded-xl">
            <Link to="/assistant">
              <Bot className="size-4" /> {t("dash.quickChat")}
            </Link>
          </Button>
          <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs sm:ml-auto">
            {dataLoading
              ? t("common.dataLoading")
              : `${stats.periodLabel} · ${source === "backend" ? t("dash.apiConnected") : t("dash.localDemo")}`}
          </Badge>
        </div>

        {/* Fatigue Check-in Banner */}
        {fatigue && fatigue.isFatigued ? (
          <div
            role="status"
            className="flex flex-col gap-3 rounded-3xl border border-warning/30 bg-warning-soft p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-warning/15 text-warning">
                <HeartPulse className="size-5" />
              </span>
              <div>
                <p className="font-semibold text-foreground">
                  {fatigue.hoursWorked > fatigue.limitHours
                    ? t("dash.burnoutTitle")
                        .replace("{hours}", String(fatigue.hoursWorked))
                        .replace("{date}", fatigue.date)
                    : t("dash.streakTitle").replace("{days}", String(fatigue.streakDays))}
                </p>
                <p className="text-sm text-muted-foreground">
                  {fatigueNote ||
                    (fatigue.hoursWorked > fatigue.limitHours
                      ? t("fatigue.high")
                          .replace("{hours}", String(fatigue.hoursWorked))
                          .replace("{date}", fatigue.date)
                          .replace("{limit}", String(fatigue.limitHours))
                      : t("fatigue.streak").replace("{days}", String(fatigue.streakDays)))}
                </p>
              </div>
            </div>
            <Button asChild variant="outline" className="shrink-0 rounded-xl bg-card">
              <Link to="/assistant">{t("dash.quickChat")}</Link>
            </Button>
          </div>
        ) : null}

        {/* KPI cards */}
        {dataLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true" aria-label={t("common.dataLoading")}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-3xl border border-border bg-card p-5 shadow-card" />
            ))}
          </div>
        ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label={t("dash.weeklyEarnings")}
            value={formatINR(stats.currentWeekEarnings)}
            hint={
              stats.weekOverWeekPct !== null
                ? `${stats.weekOverWeekPct >= 0 ? "↑" : "↓"} ${Math.abs(stats.weekOverWeekPct)}% vs ${stats.previousPeriodLabel} (${formatINR(stats.previousWeekEarnings)})`
                : t("dash.avgRate").replace("{rate}", formatINR(stats.avgHourlyRate))
            }
            icon={IndianRupee}
            tone={stats.weekOverWeekPct !== null && stats.weekOverWeekPct < 0 ? "warning" : "primary"}
          />
          <StatCard
            label={t("dash.hoursWorked")}
            value={`${stats.totalHoursWorked} ${t("common.hrs")}`}
            hint={
              fatigue
                ? t("dash.todayHours")
                    .replace("{date}", fatigue.date)
                    .replace("{hours}", String(fatigue.hoursWorked))
                    .replace("{limit}", String(fatigue.limitHours))
                : undefined
            }
            icon={Clock}
            tone={fatigue?.isFatigued ? "warning" : "default"}
          />
          <StatCard
            label={t("dash.jobsCompleted")}
            value={stats.totalJobs}
            hint={t("dash.activePlatforms").replace("{count}", String(platformEntries.length))}
            icon={Wallet}
            tone="success"
          />
          <StatCard
            label={t("dash.underpaidJobs")}
            value={stats.underpaidJobs}
            hint={
              stats.totalShortfall > 0
                ? t("dash.shortfallHint").replace("{amount}", formatINR(stats.totalShortfall))
                : t("dash.noShortfalls")
            }
            icon={FileWarning}
            tone={stats.underpaidJobs > 0 ? "warning" : "success"}
          />
        </div>
        )}

        {/* AI Weekly Insight */}
        <SectionCard
          title={t("dash.aiInsight")}
          description={stats.periodLabel}
          action={
            <div className="flex flex-wrap items-center gap-2">
              {insightProvider ? (
                <Badge
                  variant={insightProvider === "groq" ? "secondary" : "outline"}
                  className="rounded-full text-[11px]"
                >
                  {insightProvider === "groq"
                    ? t("common.aiGenerated")
                    : t("common.dataSummary")}
                </Badge>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={insightLoading || dataLoading}
                onClick={() => loadInsights(jobs, stats, language)}
                className="rounded-xl bg-card"
              >
                <RefreshCw className={`size-3.5 ${insightLoading ? "animate-spin" : ""}`} />
                {insightText ? t("common.regenerate") : t("common.retry")}
              </Button>
              <Button asChild variant="ghost" size="sm" className="rounded-xl">
                <Link to="/weekly-summary">
                  {t("dash.fullSummary")} <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          }
          className="border-primary/20 bg-primary-soft/60"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Sparkles className="size-5" />
            </span>
            <div className="min-w-0 flex-1" aria-live="polite">
              {insightLoading ? (
                <p className="text-sm text-muted-foreground">{t("dash.generatingInsight")}</p>
              ) : (
                <RichText text={insightText} />
              )}
            </div>
          </div>
        </SectionCard>

        {/* Chart + Platform Breakdown */}
        <div className="grid gap-6 lg:grid-cols-3">
          <SectionCard
            title={t("dash.chartTitle")}
            description={dataLoading ? t("common.dataLoading") : stats.periodLabel}
            className="lg:col-span-2"
          >
            {dataLoading ? (
              <div className="h-[240px] w-full animate-pulse rounded-2xl bg-secondary" />
            ) : (
              <EarningsChart
                data={stats.weeklyEarnings}
                height={240}
                ariaLabel={`${t("dash.chartTitle")} (${stats.periodLabel})`}
              />
            )}
          </SectionCard>

          <SectionCard
            title={t("dash.platformTitle")}
            description={
              dataLoading
                ? t("common.dataLoading")
                : `${stats.periodLabel} · ${t("common.total")} ${formatINR(stats.totalEarnings)}`
            }
          >
            <div className="space-y-4">
              {dataLoading ? (
                <div className="space-y-3">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-8 animate-pulse rounded-xl bg-secondary" />
                  ))}
                </div>
              ) : platformEntries.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("dash.emptyPlatforms")}</p>
              ) : (
                platformEntries.map(([name, amount]) => {
                  const meta = platforms.find((p) => p.name === name);
                  const pct = Math.round((amount / maxPlatformVal) * 100);
                  return (
                    <div key={name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 font-medium">
                          <span
                            className="flex size-6 items-center justify-center rounded-lg text-[10px] font-bold text-white"
                            style={{ backgroundColor: meta?.color ?? "#0f766e" }}
                          >
                            {meta?.initials ?? name[0]}
                          </span>
                          {name}
                        </span>
                        <span className="font-semibold">{formatINR(amount)}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: meta?.color ?? "#0f766e",
                          }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </SectionCard>
        </div>

        {/* Recent Jobs + Savings Mini */}
        <div className="grid gap-6 lg:grid-cols-3">
          <SectionCard
            title={t("dash.recentJobs")}
            description={dataLoading ? t("common.dataLoading") : `${showingText} · ${stats.periodLabel}`}
            action={
              <Button asChild variant="ghost" size="sm" className="rounded-xl">
                <Link to="/history">
                  {t("dash.viewAll")} <ArrowRight className="size-4" />
                </Link>
              </Button>
            }
            className="lg:col-span-2"
          >
            {dataLoading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-secondary" />
                ))}
              </div>
            ) : (
            <div className="divide-y divide-border">
              {recentPreview.map((job) => {
                const isUnderpaid = job.status === "Possible Underpayment";
                return (
                  <div
                    key={job.id}
                    className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{job.platform}</p>
                        <span className="text-xs text-muted-foreground">
                          {t(`gig.${job.gig_type}`, job.gig_type)} · {job.date}
                        </span>
                        <Badge
                          variant={isUnderpaid ? "destructive" : "secondary"}
                          className="rounded-full text-[11px]"
                        >
                          {isUnderpaid ? <AlertTriangle className="mr-1 size-3" /> : null}
                          {isUnderpaid ? t("common.underpaid") : t("common.fair")}
                        </Badge>
                        <Badge variant="outline" className="rounded-full text-[10px]">
                          {isSampleJob(job) ? t("common.sample") : t("common.userAdded")}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {job.distance > 0 ? `${job.distance} km · ` : ""}
                        {job.hours_worked} {t("common.hrs")} · {job.location || "General Area"} (
                        {t(`shift.${job.time_of_day}`, job.time_of_day)})
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-bold">{formatINR(job.payment)}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {t("common.fair")}: {formatINR(job.expected_payment)}
                        </p>
                      </div>
                      {isUnderpaid ? (
                        <Button asChild size="sm" variant="outline" className="rounded-xl">
                          <Link
                            to="/complaint"
                            search={{
                              platform: job.platform,
                              gigType: job.gig_type,
                              date: job.date,
                              actualFare: String(job.payment),
                              expectedFare: String(job.expected_payment),
                              distance: String(job.distance || ""),
                              hoursWorked: String(job.hours_worked || ""),
                            }}
                          >
                            {t("dash.draftComplaint")}
                          </Link>
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </SectionCard>

          <SectionCard
            title={t("dash.savingsGoal")}
            description={dataLoading ? t("common.dataLoading") : savingsGoal.goal_name}
            action={
              <Button asChild variant="ghost" size="sm" className="rounded-xl">
                <Link to="/savings">{t("dash.manage")}</Link>
              </Button>
            }
          >
            {dataLoading ? (
              <div className="h-24 animate-pulse rounded-2xl bg-secondary" />
            ) : (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold">{formatINR(savingsGoal.current_saved)}</span>
                <span className="text-sm text-muted-foreground">
                  {t("dash.ofTarget").replace("{amount}", formatINR(savingsGoal.goal_amount))}
                </span>
              </div>
              <Progress value={savingsPct} className="h-3" />
              <p className="text-xs text-muted-foreground">
                {savingsPct}% · {formatINR(Math.max(0, savingsGoal.goal_amount - savingsGoal.current_saved))}{" "}
                {t("savings.remaining").toLowerCase()}.
              </p>
            </div>
            )}
          </SectionCard>
        </div>
      </div>
    </AppShell>
  );
}
