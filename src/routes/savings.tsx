import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { PiggyBank, RefreshCw, Sparkles, TrendingUp } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/AppShell";
import { SectionCard } from "@/components/common/SectionCard";
import { StatCard } from "@/components/common/StatCard";
import { RichText } from "@/components/common/RichText";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  calculateSavingsPlanLocal,
  computeStatsLocal,
  fetchJobs,
  fetchSavings,
  getLocaleForLanguage,
  saveSavings,
} from "@/lib/api";
import { getSavingsAdvice } from "@/lib/ai";
import { buildSavingsExtra200Note } from "@/lib/ai-fallbacks";
import { formatINR, savings as defaultSavings, type SavingsGoal } from "@/lib/mock-data";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/savings")({
  head: () => ({
    meta: [{ title: "Savings — GigShield" }],
  }),
  component: SavingsPage,
});

function SavingsPage() {
  const { t, language } = useLanguage();
  const [goal, setGoal] = useState<SavingsGoal>(defaultSavings);
  const [weeklyEarnings, setWeeklyEarnings] = useState<number>(0);
  const [periodLabel, setPeriodLabel] = useState<string>(t("common.last7Days"));
  const [advice, setAdvice] = useState<string>("");
  const [adviceProvider, setAdviceProvider] = useState<string>("");
  const [adviceLoading, setAdviceLoading] = useState<boolean>(true);
  const [dataLoading, setDataLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);
  const reqIdRef = useRef(0);

  const refreshAdvice = async (targetGoal: SavingsGoal, weekly: number, lang: string) => {
    const myId = ++reqIdRef.current;
    setAdviceLoading(true);
    setAdvice("");
    setAdviceProvider("");
    const plan = calculateSavingsPlanLocal(targetGoal, weekly);
    try {
      const res = await getSavingsAdvice(
        plan.goalAmount,
        plan.currentSaved,
        weekly,
        plan.weeklyContribution,
        plan.estimatedWeeksToGoal,
        lang,
      );
      if (myId !== reqIdRef.current) return;
      const extraNote =
        plan.remaining > 0 && plan.extra200WeeksSaved > 0
          ? `\n\n${buildSavingsExtra200Note(
              lang,
              plan.weeklyContribution + 200,
              plan.extra200WeeksToGoal,
              plan.extra200WeeksSaved,
            )}`
          : "";
      setAdvice(`${res.text}${extraNote}`);
      setAdviceProvider(res.provider);
    } finally {
      if (myId === reqIdRef.current) setAdviceLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    setAdviceLoading(true);
    Promise.all([fetchSavings(), fetchJobs()]).then(([s, { jobs }]) => {
      if (!active) return;
      const stats = computeStatsLocal(jobs, new Date(), getLocaleForLanguage(language));
      const weekly = stats.currentWeekEarnings;
      setGoal(s);
      setWeeklyEarnings(weekly);
      setPeriodLabel(stats.periodLabel);
      setDataLoading(false);
      refreshAdvice(s, weekly, language);
    });
    return () => {
      active = false;
    };
  }, [language]);

  const plan = calculateSavingsPlanLocal(goal, weeklyEarnings);

  const persistGoal = async (next: SavingsGoal) => {
    if (next.goal_amount < 0 || next.current_saved < 0) {
      toast.error(t("savings.negError"));
      return;
    }
    setSaving(true);
    try {
      const saved = await saveSavings(next);
      setGoal(saved);
      await refreshAdvice(saved, weeklyEarnings, language);
      toast.success(t("savings.update"));
    } finally {
      setSaving(false);
    }
  };

  const quickDeposit = (amount: number) => {
    persistGoal({ ...goal, current_saved: goal.current_saved + amount });
  };

  return (
    <AppShell title={t("savings.title")} subtitle={t("savings.subtitle")}>
      <div className="space-y-6">
        {dataLoading ? (
          <div className="grid gap-4 sm:grid-cols-3" aria-busy="true" aria-label={t("common.dataLoading")}>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-3xl border border-border bg-card p-5 shadow-card" />
            ))}
          </div>
        ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label={t("savings.savedSoFar")}
            value={formatINR(plan.currentSaved)}
            hint={`${plan.progressPercent}% ${t("dash.ofTarget").replace("{amount}", formatINR(plan.goalAmount))}`}
            icon={PiggyBank}
            tone="primary"
          />
          <StatCard
            label={t("savings.remaining")}
            value={formatINR(plan.remaining)}
            hint={goal.goal_name}
            icon={TrendingUp}
          />
          <StatCard
            label={t("savings.timeline")}
            value={
              plan.estimatedWeeksToGoal === 0
                ? t("savings.reached")
                : t("savings.weeks").replace("{count}", String(plan.estimatedWeeksToGoal))
            }
            hint={t("savings.perWeekHint")
              .replace("{amount}", formatINR(plan.weeklyContribution))
              .replace("{weekly}", formatINR(weeklyEarnings))
              .replace("{period}", periodLabel)}
            tone={plan.estimatedWeeksToGoal === 0 ? "success" : "default"}
          />
        </div>
        )}

        <SectionCard title={goal.goal_name} description={t("savings.goalProgress")}>
          <Progress value={plan.progressPercent} className="h-4" />
          <div className="mt-4 flex flex-wrap gap-2">
            {[100, 500, 1000].map((amt) => (
              <Button
                key={amt}
                variant="outline"
                size="sm"
                disabled={saving}
                onClick={() => quickDeposit(amt)}
                className="rounded-full"
              >
                + {formatINR(amt)}
              </Button>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title={t("savings.coach")}
          description={t("savings.formulaHint")
            .replace("{weekly}", formatINR(plan.weeklyContribution))
            .replace("{weeks}", String(plan.estimatedWeeksToGoal))}
          className="border-primary/20 bg-primary-soft/60"
          action={
            <div className="flex flex-wrap items-center gap-2">
              {adviceProvider ? (
                <Badge
                  variant={adviceProvider === "groq" ? "secondary" : "outline"}
                  className="rounded-full text-[11px]"
                >
                  {adviceProvider === "groq" ? t("common.aiGenerated") : t("common.dataSummary")}
                </Badge>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                disabled={adviceLoading || dataLoading}
                onClick={() => refreshAdvice(goal, weeklyEarnings, language)}
                className="rounded-xl bg-card"
              >
                <RefreshCw className={`size-3.5 ${adviceLoading ? "animate-spin" : ""}`} />
                {advice ? t("common.regenerate") : t("common.retry")}
              </Button>
            </div>
          }
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Sparkles className="size-5" />
            </span>
            <div className="min-w-0 flex-1" aria-live="polite">
              {adviceLoading ? (
                <p className="text-sm text-muted-foreground">{t("savings.loadingAdvice")}</p>
              ) : (
                <RichText text={advice} />
              )}
            </div>
          </div>
        </SectionCard>

        <SectionCard title={t("savings.editGoal")}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              persistGoal(goal);
            }}
            className="grid gap-4 sm:grid-cols-3"
          >
            <div className="space-y-2 sm:col-span-3">
              <Label htmlFor="goalName">{t("savings.goalName")}</Label>
              <Input
                id="goalName"
                required
                value={goal.goal_name}
                onChange={(e) => setGoal({ ...goal, goal_name: e.target.value })}
                className="h-11 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="goalAmt">{t("savings.targetAmount")}</Label>
              <Input
                id="goalAmt"
                type="number"
                min="0"
                required
                value={goal.goal_amount}
                onChange={(e) => setGoal({ ...goal, goal_amount: Number(e.target.value) || 0 })}
                className="h-11 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="savedAmt">{t("savings.currentSaved")}</Label>
              <Input
                id="savedAmt"
                type="number"
                min="0"
                required
                value={goal.current_saved}
                onChange={(e) => setGoal({ ...goal, current_saved: Number(e.target.value) || 0 })}
                className="h-11 rounded-xl"
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={saving} className="h-11 w-full rounded-xl">
                {saving ? t("common.loading") : t("savings.update")}
              </Button>
            </div>
          </form>
        </SectionCard>
      </div>
    </AppShell>
  );
}
