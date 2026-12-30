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
  saveSavings,
} from "@/lib/api";
import { getSavingsAdvice } from "@/lib/ai";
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
  const [saving, setSaving] = useState(false);
  const reqIdRef = useRef(0);

  const refreshAdvice = async (targetGoal: SavingsGoal, weekly: number, lang: string) => {
    const myId = ++reqIdRef.current;
    setAdviceLoading(true);
    setAdvice("");
    setAdviceProvider("");
    const plan = calculateSavingsPlanLocal(targetGoal, weekly);
    try {
      const text = await getSavingsAdvice(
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
          ? `\n\nAdding ₹200/week more (${formatINR(plan.weeklyContribution + 200)}/week) cuts the timeline to ${plan.extra200WeeksToGoal} week(s) — ${plan.extra200WeeksSaved} week(s) sooner.`
          : "";
      setAdvice(`${text}${extraNote}`);
      setAdviceProvider("synchronized");
    } finally {
      if (myId === reqIdRef.current) setAdviceLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    setAdviceLoading(true);
    Promise.all([fetchSavings(), fetchJobs()]).then(([s, { jobs }]) => {
      if (!active) return;
      const stats = computeStatsLocal(jobs);
      const weekly = stats.currentWeekEarnings;
      setGoal(s);
      setWeeklyEarnings(weekly);
      setPeriodLabel(stats.periodLabel);
      refreshAdvice(s, weekly, language);
    });
    return () => {
      active = false;
    };
  }, [language]);

  const plan = calculateSavingsPlanLocal(goal, weeklyEarnings);

  const persistGoal = async (next: SavingsGoal) => {
    if (next.goal_amount < 0 || next.current_saved < 0) {
      toast.error("Amounts cannot be negative.");
      return;
    }
    setSaving(true);
    try {
      const saved = await saveSavings(next);
      setGoal(saved);
      await refreshAdvice(saved, weeklyEarnings, language);
      toast.success("Savings goal updated!");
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
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label={t("savings.savedSoFar")}
            value={formatINR(plan.currentSaved)}
            hint={`${plan.progressPercent}% of ${formatINR(plan.goalAmount)}`}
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
                ? "Reached!"
                : `${plan.estimatedWeeksToGoal} week${plan.estimatedWeeksToGoal > 1 ? "s" : ""}`
            }
            hint={`${formatINR(plan.weeklyContribution)}/week (15% of ${formatINR(weeklyEarnings)} earned ${periodLabel})`}
            tone={plan.estimatedWeeksToGoal === 0 ? "success" : "default"}
          />
        </div>

        <SectionCard title={goal.goal_name} description="Progress toward your target">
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
          description={`${formatINR(plan.weeklyContribution)}/week · ${plan.estimatedWeeksToGoal} week(s)`}
          className="border-primary/20 bg-primary-soft/60"
          action={
            <div className="flex items-center gap-2">
              {adviceProvider ? (
                <Badge variant="outline" className="rounded-full text-[11px]">
                  {t("common.dataSummary")}
                </Badge>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                disabled={adviceLoading}
                onClick={() => refreshAdvice(goal, weeklyEarnings, language)}
                className="rounded-xl bg-card"
              >
                <RefreshCw className={`size-3.5 ${adviceLoading ? "animate-spin" : ""}`} />
                {t("common.retry")}
              </Button>
            </div>
          }
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Sparkles className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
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
              <Label htmlFor="goalName">Goal Name</Label>
              <Input
                id="goalName"
                required
                value={goal.goal_name}
                onChange={(e) => setGoal({ ...goal, goal_name: e.target.value })}
                className="h-11 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="goalAmt">Target Amount (₹)</Label>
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
              <Label htmlFor="savedAmt">Current Saved (₹)</Label>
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
