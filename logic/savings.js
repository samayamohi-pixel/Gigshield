// Calculates progress and timeline towards the worker's savings goal using ONE consistent formula
import { roundNumber } from '../utils/helpers.js';

export const DEFAULT_SAVINGS_RATE = 0.15;
export const MIN_WEEKLY_CONTRIBUTION = 250;

export function calculateSavingsPlan(savings, weeklyEarnings = 0, customWeeklyContribution = 0) {
  const goal = Math.max(0, Number(savings?.goal_amount) || 0);
  const saved = Math.max(0, Number(savings?.current_saved) || 0);
  const remaining = roundNumber(Math.max(goal - saved, 0));
  const progressPercent = goal === 0 ? 0 : roundNumber(Math.min((saved / goal) * 100, 100), 1);

  const weeklyContribution =
    customWeeklyContribution > 0
      ? roundNumber(customWeeklyContribution)
      : Math.max(MIN_WEEKLY_CONTRIBUTION, Math.round((Number(weeklyEarnings) || 0) * DEFAULT_SAVINGS_RATE));

  const estimatedWeeksToGoal =
    remaining > 0 && weeklyContribution > 0 ? Math.ceil(remaining / weeklyContribution) : 0;
  const estimatedDaysToGoal =
    remaining > 0 && weeklyContribution > 0
      ? Math.ceil(remaining / (weeklyContribution / 7))
      : 0;

  return {
    goalAmount: goal,
    currentSaved: saved,
    remaining,
    progressPercent,
    weeklyContribution,
    estimatedWeeksToGoal,
    estimatedDaysToGoal,
  };
}

// Kept for backward compatibility with existing callers
export function calculateSavingsProgress(savings, avgDailySavings = 0) {
  return calculateSavingsPlan(savings, avgDailySavings * 7);
}
