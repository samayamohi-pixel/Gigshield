// Flags a fatigue warning when a job's hours worked exceed the safe daily limit
import { FATIGUE_LIMIT_HOURS } from '../utils/constants.js';

export function checkFatigue(job) {
  const hours = Number(job.hours_worked) || 0;
  const isFatigued = hours > FATIGUE_LIMIT_HOURS;

  return {
    isFatigued,
    message: isFatigued
      ? `Fatigue Warning: ${hours} hours worked exceeds the safe limit of ${FATIGUE_LIMIT_HOURS} hours.`
      : null,
  };
}