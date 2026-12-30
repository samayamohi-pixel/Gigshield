import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Clock,
  FileWarning,
  HeartPulse,
  IndianRupee,
  PlusCircle,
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
  type DailyFatigueResult,
  type WeeklyStats,
} from "@/lib/api";
import { generateWeeklyInsights, getFatigueCheckIn } from "@/lib/ai";
import { formatINR, platforms, savings as defaultSavings, type GigJob, type SavingsGoal } from "@/lib/mock-data";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [{ title: "Dashboard — GigShield" }],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { t, language } = useLanguage();
  const [jobs, setJobs] = useState<GigJob[]>([]);
  const [stats, setStats] = useState<WeeklyStats>({
    periodLabel: "Last 7 days",
    previousPeriodLabel: "Previous 7 days",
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
    allTime: {
      totalEarnings: 0,
      totalHoursWorked: 0,
      totalJobs: 0,
      underpaidJobs: 0,
      totalShortfall: 0,
      nightUnderpaid: 0,
      avgHourlyRate: 0,
      platformBreakdown: {},
    },
  });
  const [savingsGoal, setSavingsGoal] = useState<SavingsGoal>(defaultSavings);
  const [fatigue, setFatigue] = useState<DailyFatigueResult | null>(null);
  const [fatigueNote, setFatigueNote] = useState<string>("");
  const [insightText, setInsightText] = useState<string>("Analyzing your weekly earnings...");
  const [source, setSource] = useState<"backend" | "local">("local");

  useEffect(() => {
    let active = true;
    async function load() {
      const [{ jobs: loadedJobs, source: loadedSource }, savedGoal] = await Promise.all([
        fetchJobs(),
        fetchSavings(),
      ]);
      if (!active) return;
      setJobs(loadedJobs);
      setSource(loadedSource);
      setSavingsGoal(savedGoal);

      const computed = computeStatsLocal(loadedJobs);
      setStats(computed);

      const daily = computeDailyFatigueLocal(loadedJobs);
      setFatigue(daily);

      const [insightRes, checkIn] = await Promise.all([
        generateWeeklyInsights(loadedJobs, computed, language),
        daily.isFatigued ? getFatigueCheckIn(daily.hoursWorked, language) : Promise.resolve(""),
      ]);
      if (!active) return;
      setInsightText(insightRes.text);
      setFatigueNote(checkIn);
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
          <Badge variant="secondary" className="ml-auto rounded-full px-3 py-1 text-xs">
            {stats.periodLabel} · {source === "backend" ? "API connected" : "Local demo mode"}
          </Badge>
        </div>

        {/* Fatigue Check-in Banner */}
        {fatigue && fatigue.isFatigued ? (
          <div className="flex flex-col gap-3 rounded-3xl border border-warning/30 bg-warning-soft p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-warning/15 text-warning">
                <HeartPulse className="size-5" />
              </span>
              <div>
                <p className="font-semibold text-foreground">
                  Burnout Check-in: {fatigue.hoursWorked} hrs logged today
                </p>
                <p className="text-sm text-muted-foreground">
                  {fatigueNote || fatigue.message}
                </p>
              </div>
            </div>
            <Button asChild variant="outline" className="shrink-0 rounded-xl bg-card">
              <Link to="/assistant">Talk to AI</Link>
            </Button>
          </div>
        ) : null}

        {/* KPI cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label={t("dash.weeklyEarnings")}
            value={formatINR(stats.currentWeekEarnings || stats.totalEarnings)}
            hint={
              stats.weekOverWeekPct !== null
                ? `${stats.weekOverWeekPct >= 0 ? "↑" : "↓"} ${Math.abs(stats.weekOverWeekPct)}% vs last week (${formatINR(stats.previousWeekEarnings)})`
                : `Avg ${formatINR(stats.avgHourlyRate)}/hr across platforms`
            }
            icon={IndianRupee}
            tone={
              stats.weekOverWeekPct !== null && stats.weekOverWeekPct < 0
                ? "warning"
                : "primary"
            }
          />
          <StatCard
            label={t("dash.hoursWorked")}
            value={`${stats.totalHoursWorked} hrs`}
            hint={
              fatigue
                ? `Today: ${fatigue.hoursWorked}h / ${fatigue.limitHours}h safe limit`
                : undefined
            }
            icon={Clock}
            tone={fatigue?.isFatigued ? "warning" : "default"}
          />
          <StatCard
            label={t("dash.jobsCompleted")}
            value={stats.totalJobs}
            hint={`${platformEntries.length} active platform(s)`}
            icon={Wallet}
            tone="success"
          />
          <StatCard
            label={t("dash.underpaidJobs")}
            value={stats.underpaidJobs}
            hint={
              stats.totalShortfall > 0
                ? `${formatINR(stats.totalShortfall)} estimated shortfall`
                : "No shortfalls detected"
            }
            icon={FileWarning}
            tone={stats.underpaidJobs > 0 ? "warning" : "success"}
          />
        </div>

        {/* AI Weekly Insight */}
        <SectionCard
          title={t("dash.aiInsight")}
          description="Patterns beyond raw totals — generated from your recent shifts"
          action={
            <Button asChild variant="ghost" size="sm" className="rounded-xl">
              <Link to="/weekly-summary">
                Full Summary <ArrowRight className="size-4" />
              </Link>
            </Button>
          }
          className="border-primary/20 bg-primary-soft/60"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Sparkles className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <RichText text={insightText} />
            </div>
          </div>
        </SectionCard>

        {/* Chart + Platform Breakdown */}
        <div className="grid gap-6 lg:grid-cols-3">
          <SectionCard
            title="Weekly Earnings Trend"
            description="Unified daily income across all gig apps"
            className="lg:col-span-2"
          >
            <EarningsChart data={stats.weeklyEarnings} height={240} />
          </SectionCard>

          <SectionCard
            title="Earnings by Platform"
            description={`${stats.periodLabel} · Total ${formatINR(stats.totalEarnings)}`}
          >
            <div className="space-y-4">
              {platformEntries.length === 0 ? (
                <p className="text-sm text-muted-foreground">Log a job to see platform totals.</p>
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
            description="Fairness status checked automatically"
            action={
              <Button asChild variant="ghost" size="sm" className="rounded-xl">
                <Link to="/history">
                  View all <ArrowRight className="size-4" />
                </Link>
              </Button>
            }
            className="lg:col-span-2"
          >
            <div className="divide-y divide-border">
              {jobs.slice(0, 5).map((job) => {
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
                          {job.gig_type} · {job.date}
                        </span>
                        <Badge
                          variant={isUnderpaid ? "destructive" : "secondary"}
                          className="rounded-full text-[11px]"
                        >
                          {isUnderpaid ? (
                            <AlertTriangle className="mr-1 size-3" />
                          ) : null}
                          {job.status}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {job.distance > 0 ? `${job.distance} km · ` : ""}
                        {job.hours_worked} hrs · {job.location || "General Area"} ({job.time_of_day})
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-bold">{formatINR(job.payment)}</p>
                        <p className="text-[11px] text-muted-foreground">
                          Fair: {formatINR(job.expected_payment)}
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
          </SectionCard>

          <SectionCard
            title="Savings Goal"
            description={savingsGoal.goal_name}
            action={
              <Button asChild variant="ghost" size="sm" className="rounded-xl">
                <Link to="/savings">Manage</Link>
              </Button>
            }
          >
            <div className="space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold">{formatINR(savingsGoal.current_saved)}</span>
                <span className="text-sm text-muted-foreground">
                  of {formatINR(savingsGoal.goal_amount)}
                </span>
              </div>
              <Progress value={savingsPct} className="h-3" />
              <p className="text-xs text-muted-foreground">
                {savingsPct}% complete —{" "}
                {formatINR(Math.max(0, savingsGoal.goal_amount - savingsGoal.current_saved))}{" "}
                remaining.
              </p>
            </div>
          </SectionCard>
        </div>
      </div>
    </AppShell>
  );
}
