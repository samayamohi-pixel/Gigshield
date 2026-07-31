// Calculates a job's expected payment and flags it as fair or possibly underpaid
import {
  BASE_FARE,
  DISTANCE_RATES,
  HOURLY_RATES,
  DISTANCE_BASED_GIGS,
  TIME_BASED_GIGS,
  FAIRNESS_THRESHOLD_PERCENT,
  JOB_STATUS,
} from '../utils/constants.js';
import { roundNumber } from '../utils/helpers.js';

// Picks the right formula (distance-based or time-based) based on gig_type
export function calculateExpectedPayment(job) {
  const { gig_type, distance, hours_worked } = job;

  if (DISTANCE_BASED_GIGS.includes(gig_type)) {
    const rate = DISTANCE_RATES[gig_type];
    const km = Number(distance) || 0;
    return roundNumber(BASE_FARE + km * rate);
  }

  if (TIME_BASED_GIGS.includes(gig_type)) {
    const rate = HOURLY_RATES[gig_type];
    const hours = Number(hours_worked) || 0;
    return roundNumber(hours * rate);
  }

  // Unknown gig type — simplest safe fallback for a hackathon MVP
  return 0;
}

// Compares actual payment against the expected payment for this gig type
export function checkFairness(job) {
  const expectedPayment = calculateExpectedPayment(job);
  const actual = Number(job.payment) || 0;

  if (expectedPayment === 0) {
    return { expectedPayment: 0, difference: 0, status: JOB_STATUS.FAIR };
  }

  const difference = roundNumber(actual - expectedPayment);
  const percentBelow = ((expectedPayment - actual) / expectedPayment) * 100;

  const status =
    percentBelow > FAIRNESS_THRESHOLD_PERCENT ? JOB_STATUS.UNDERPAID : JOB_STATUS.FAIR;

  return { expectedPayment, difference, status };
}