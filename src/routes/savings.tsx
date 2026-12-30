import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PiggyBank, Sparkles, TrendingUp } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/AppShell";
import { SectionCard } from "@/components/common/SectionCard";
import { StatCard } from "@/components/common/StatCard";
import { RichText } from "@/components/common/RichText";
import { Button } from "@/components/ui/button";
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
  const [periodLabel, setPeriodLabel] = useState<string>("Last 7 days");
  const [advice, setAdvice] = useState<string>("Loading personalized savings advice...");
  const [saving, setSaving] = useState(false);

  const refreshAdvice = async (targetGoal: SavingsGoal, weekly: number) => {
    const plan = calculateSavingsPlanLocal(targetGoal, weekly);
    const text = await getSavingsAdvice(
      plan.goalAmount,
      plan.currentSaved,
      weekly,
      plan.weeklyContribution,
      plan.estimatedWeeksToGoal,
      language,
    );
    setAdvice(text);
  };

  useEffect(() => {
    Promise.all([fetchSavings(), fetchJobs()]).then(([s, { jobs }]) => {
      const stats = computeStatsLocal(jobs);
      // Use strictly last-7-days earnings so tracker & AI coach agree!
      const weekly = stats.currentWeekEarnings;
      setGoal(s);
      setWeeklyEarnings(weekly);
      setPeriodLabel(stats.periodLabel);
      refreshAdvice(s, weekly);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      await refreshAdvice(saved, weeklyEarnings);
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
            hint={`Saving ${formatINR(plan.weeklyContribution)}/week (15% of ${formatINR(weeklyEarnings)} earned ${periodLabel})`}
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
          description={`Synchronized with tracker: ${formatINR(plan.weeklyContribution)}/week · ${plan.estimatedWeeksToGoal} week(s)`}
          className="border-primary/20 bg-primary-soft/60"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Sparkles className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <RichText text={advice} />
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
                {saving ? "Saving..." : t("savings.update")}
              </Button>
            </div>
          </form>
        </SectionCard>
      </div>
    </AppShell>
  );
}
