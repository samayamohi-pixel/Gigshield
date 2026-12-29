import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PiggyBank, Sparkles, TrendingUp } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/AppShell";
import { SectionCard } from "@/components/common/SectionCard";
import { StatCard } from "@/components/common/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { computeStatsLocal, fetchJobs, fetchSavings, saveSavings } from "@/lib/api";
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
  const [weeklyAvg, setWeeklyAvg] = useState<number>(3500);
  const [advice, setAdvice] = useState<string>("Loading personalized savings advice...");
  const [saving, setSaving] = useState(false);

  const refreshAdvice = async (targetGoal: SavingsGoal, avg: number) => {
    const text = await getSavingsAdvice(targetGoal.goal_amount, targetGoal.current_saved, avg, language);
    setAdvice(text);
  };

  useEffect(() => {
    Promise.all([fetchSavings(), fetchJobs()]).then(([s, { jobs }]) => {
      const stats = computeStatsLocal(jobs);
      const avg = stats.totalEarnings || 3500;
      setGoal(s);
      setWeeklyAvg(avg);
      refreshAdvice(s, avg);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  const pct =
    goal.goal_amount > 0 ? Math.min(100, Math.round((goal.current_saved / goal.goal_amount) * 100)) : 0;
  const remaining = Math.max(0, goal.goal_amount - goal.current_saved);
  const suggestedWeeklySave = Math.max(250, Math.round(weeklyAvg * 0.15));
  const estWeeks = remaining > 0 ? Math.ceil(remaining / suggestedWeeklySave) : 0;

  const persistGoal = async (next: SavingsGoal) => {
    setSaving(true);
    try {
      const saved = await saveSavings(next);
      setGoal(saved);
      await refreshAdvice(saved, weeklyAvg);
      toast.success("Savings goal updated!");
    } finally {
      setSaving(false);
    }
  };

  const quickDeposit = (amount: number) => {
    persistGoal({ ...goal, current_saved: goal.current_saved + amount });
  };

  return (
    <AppShell
      title={t("savings.title")}
      subtitle={t("savings.subtitle")}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label={t("savings.savedSoFar")}
            value={formatINR(goal.current_saved)}
            hint={`${pct}% of ${formatINR(goal.goal_amount)}`}
            icon={PiggyBank}
            tone="primary"
          />
          <StatCard
            label={t("savings.remaining")}
            value={formatINR(remaining)}
            hint={goal.goal_name}
            icon={TrendingUp}
          />
          <StatCard
            label={t("savings.timeline")}
            value={estWeeks === 0 ? "Reached!" : `${estWeeks} week${estWeeks > 1 ? "s" : ""}`}
            hint={`At ~${formatINR(suggestedWeeklySave)}/week`}
            tone={estWeeks === 0 ? "success" : "default"}
          />
        </div>

        <SectionCard title={goal.goal_name} description="Progress toward your target">
          <Progress value={pct} className="h-4" />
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
          className="border-primary/20 bg-primary-soft/60"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Sparkles className="size-5" />
            </span>
            <p className="text-sm leading-relaxed">{advice}</p>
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
