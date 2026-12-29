// Calculates a job's expected payment and flags it as fair or possibly underpaid
import {
  BASE_FARE,
  DISTANCE_RATES,
  HOURLY_RATES,
  DISTANCE_BASED_GIGS,
  TIME_BASED_GIGS,
  FAIRNESS_THRESHOLD_PERCENT,
  JOB_STATUS,
  normalizeGigType,
} from '../utils/constants.js';
import { roundNumber } from '../utils/helpers.js';

// Picks the right formula (distance-based or time-based) based on gig_type
export function calculateExpectedPayment(job) {
  const gigType = normalizeGigType(job.gig_type, job.role);
  const { distance, hours_worked } = job;

  if (DISTANCE_BASED_GIGS.includes(gigType)) {
    const rate = DISTANCE_RATES[gigType];
    const km = Number(distance) || 0;
    if (km <= 0) return 0;
    return roundNumber(BASE_FARE + km * rate);
  }

  if (TIME_BASED_GIGS.includes(gigType)) {
    const rate = HOURLY_RATES[gigType];
    const hours = Number(hours_worked) || 0;
    if (hours <= 0) return 0;
    return roundNumber(hours * rate);
  }

  return 0;
}

// Compares actual payment against the expected payment for this gig type
export function checkFairness(job) {
  const expectedPayment = calculateExpectedPayment(job);
  const actual = Number(job.payment) || 0;

  if (expectedPayment === 0) {
    return { expectedPayment: 0, difference: 0, percentBelow: 0, status: JOB_STATUS.FAIR };
  }

  const difference = roundNumber(actual - expectedPayment);
  const percentBelow = roundNumber(((expectedPayment - actual) / expectedPayment) * 100, 1);

  const status =
    percentBelow > FAIRNESS_THRESHOLD_PERCENT ? JOB_STATUS.UNDERPAID : JOB_STATUS.FAIR;

  return { expectedPayment, difference, percentBelow: Math.max(0, percentBelow), status };
}
