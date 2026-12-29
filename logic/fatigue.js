// Flags a fatigue warning when daily hours worked exceed the safe limit
import { FATIGUE_LIMIT_HOURS } from '../utils/constants.js';
import { roundNumber } from '../utils/helpers.js';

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

// Sums hours worked across all jobs on the same date to detect cumulative burnout
export function checkDailyFatigue(jobs = [], targetDate = null) {
  const dateStr = targetDate || new Date().toISOString().slice(0, 10);
  const dayJobs = jobs.filter((j) => (j.date || '').slice(0, 10) === dateStr);
  const totalHours = roundNumber(
    dayJobs.reduce((sum, j) => sum + (Number(j.hours_worked) || 0), 0),
    1
  );
  const isFatigued = totalHours > FATIGUE_LIMIT_HOURS;
  const isWarning = totalHours >= 6 && totalHours <= FATIGUE_LIMIT_HOURS;

  return {
    date: dateStr,
    hoursWorked: totalHours,
    limitHours: FATIGUE_LIMIT_HOURS,
    level: isFatigued ? 'high' : isWarning ? 'moderate' : 'healthy',
    isFatigued,
    message: isFatigued
      ? `You have logged ${totalHours} hours on ${dateStr}, which exceeds the safe limit of ${FATIGUE_LIMIT_HOURS} hours. Please take a proper break and hydrate.`
      : isWarning
        ? `You've worked ${totalHours} hours on ${dateStr}. Consider planning a short rest break soon.`
        : null,
  };
}
