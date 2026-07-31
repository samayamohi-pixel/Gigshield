// Calculates progress towards the worker's savings goal
import { roundNumber } from '../utils/helpers.js';

// avgDailySavings is optional — pass it in if you want an estimated completion date
export function calculateSavingsProgress(savings, avgDailySavings = 0) {
  const goal = Number(savings?.goal_amount) || 0;
  const saved = Number(savings?.current_saved) || 0;

  const remaining = roundNumber(Math.max(goal - saved, 0));
  const progressPercent = goal === 0 ? 0 : roundNumber(Math.min((saved / goal) * 100, 100));

  let estimatedDaysToGoal = null;
  if (avgDailySavings > 0 && remaining > 0) {
    estimatedDaysToGoal = Math.ceil(remaining / avgDailySavings);
  }

  return {
    currentSaved: saved,
    remaining,
    progressPercent,
    estimatedDaysToGoal,
  };
}