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

export function explainExpectedPayment(job) {
  const gigType = normalizeGigType(job.gig_type, job.role);
  const km = Number(job.distance) || 0;
  const hours = Number(job.hours_worked) || 0;

  if (DISTANCE_BASED_GIGS.includes(gigType)) {
    const rate = DISTANCE_RATES[gigType];
    if (km <= 0) {
      return { expectedPayment: 0, basis: 'distance', rate, unit: 'km', formulaLabel: 'Enter distance (>0 km) to calculate fair rate' };
    }
    const expectedPayment = roundNumber(BASE_FARE + km * rate);
    return {
      expectedPayment,
      basis: 'distance',
      rate,
      unit: 'km',
      formulaLabel: `₹${BASE_FARE} base + (${km} km × ₹${rate}/km) = ₹${expectedPayment}`,
    };
  }

  if (TIME_BASED_GIGS.includes(gigType)) {
    const rate = HOURLY_RATES[gigType];
    if (hours <= 0) {
      return { expectedPayment: 0, basis: 'hourly', rate, unit: 'hr', formulaLabel: 'Enter hours (>0 hr) to calculate fair rate' };
    }
    const expectedPayment = roundNumber(hours * rate);
    return {
      expectedPayment,
      basis: 'hourly',
      rate,
      unit: 'hr',
      formulaLabel: `${hours} hr × ₹${rate}/hr = ₹${expectedPayment}`,
    };
  }

  return { expectedPayment: 0, basis: 'unknown', rate: 0, unit: '', formulaLabel: 'Unsupported gig type' };
}

// Picks the right formula (distance-based or time-based) based on gig_type
export function calculateExpectedPayment(job) {
  return explainExpectedPayment(job).expectedPayment;
}

// Compares actual payment against the expected payment for this gig type
export function checkFairness(job) {
  const detail = explainExpectedPayment(job);
  const expectedPayment = detail.expectedPayment;
  const actual = Number(job.payment) || 0;

  if (expectedPayment === 0) {
    return { ...detail, difference: 0, percentBelow: 0, status: JOB_STATUS.FAIR };
  }

  const difference = roundNumber(actual - expectedPayment);
  const percentBelow = roundNumber(((expectedPayment - actual) / expectedPayment) * 100, 1);

  const status =
    percentBelow > FAIRNESS_THRESHOLD_PERCENT ? JOB_STATUS.UNDERPAID : JOB_STATUS.FAIR;

  return {
    ...detail,
    expectedPayment,
    difference,
    percentBelow: Math.max(0, percentBelow),
    status,
  };
}
