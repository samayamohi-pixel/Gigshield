// Flags fatigue warnings using the worker's local day boundary and multi-day streaks
import { FATIGUE_LIMIT_HOURS } from '../utils/constants.js';
import { roundNumber } from '../utils/helpers.js';

export function toLocalDateKey(input = new Date()) {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) return input;
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function checkFatigue(job) {
  const hours = Number(job.hours_worked) || 0;
  const isFatigued = hours > FATIGUE_LIMIT_HOURS;

  return {
    hoursWorked: hours,
    limitHours: FATIGUE_LIMIT_HOURS,
    isFatigued,
    message: isFatigued
      ? `Fatigue Warning: ${hours} hours worked exceeds the safe daily limit of ${FATIGUE_LIMIT_HOURS} hours.`
      : null,
  };
}

// Counts consecutive local days ending at targetDate where worker logged >= 6 hours
export function getConsecutiveLongShiftStreak(jobs = [], targetDate = null) {
  const byDate = new Map();
  for (const j of jobs) {
    const key = toLocalDateKey(j.date);
    if (!key) continue;
    byDate.set(key, (byDate.get(key) || 0) + (Number(j.hours_worked) || 0));
  }
  const baseKey = targetDate ? toLocalDateKey(targetDate) : toLocalDateKey(new Date());
  const [y, m, d] = baseKey.split('-').map(Number);
  const cursor = new Date(y, m - 1, d);
  let streak = 0;
  for (let i = 0; i < 14; i++) {
    const key = toLocalDateKey(cursor);
    if ((byDate.get(key) || 0) >= 6) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

// Sums hours worked across all jobs on the same local date + detects multi-day burnout streaks
export function checkDailyFatigue(jobs = [], targetDate = null) {
  const dateStr = targetDate ? toLocalDateKey(targetDate) : toLocalDateKey(new Date());
  const dayJobs = jobs.filter((j) => toLocalDateKey(j.date) === dateStr);
  const totalHours = roundNumber(
    dayJobs.reduce((sum, j) => sum + (Number(j.hours_worked) || 0), 0),
    1
  );
  const streakDays = getConsecutiveLongShiftStreak(jobs, dateStr);
  const isFatigued = totalHours > FATIGUE_LIMIT_HOURS || streakDays >= 5;
  const isWarning = (totalHours >= 6 && totalHours <= FATIGUE_LIMIT_HOURS) || streakDays >= 3;

  let message = null;
  if (totalHours > FATIGUE_LIMIT_HOURS) {
    message = `You have logged ${totalHours} hours on ${dateStr}, which exceeds the safe limit of ${FATIGUE_LIMIT_HOURS} hours. Please take a proper break and hydrate.`;
  } else if (streakDays >= 5) {
    message = `You've worked long shifts for ${streakDays} consecutive days. Consider taking a rest day to prevent burnout.`;
  } else if (totalHours >= 6) {
    message = `You've worked ${totalHours} hours on ${dateStr}. Consider planning a short rest break soon.`;
  }

  return {
    date: dateStr,
    hoursWorked: totalHours,
    streakDays,
    limitHours: FATIGUE_LIMIT_HOURS,
    level: isFatigued ? 'high' : isWarning ? 'moderate' : 'healthy',
    isFatigued,
    message,
  };
}
