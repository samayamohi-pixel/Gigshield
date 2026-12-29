// Central place for all fixed rates, fares, and limits used across GigShield

export const BASE_FARE = 40;

export const DISTANCE_RATES = {
  Cab: 8,
  'Food Delivery': 7,
  'Parcel Delivery': 7,
};

export const HOURLY_RATES = {
  'House Help': 250,
  Electrician: 450,
  Plumber: 500,
  Freelancer: 600,
};

export const DISTANCE_BASED_GIGS = Object.keys(DISTANCE_RATES);
export const TIME_BASED_GIGS = Object.keys(HOURLY_RATES);
export const ALL_GIG_TYPES = [...DISTANCE_BASED_GIGS, ...TIME_BASED_GIGS];

export const FATIGUE_LIMIT_HOURS = 8;

// A job is flagged as underpaid once actual payment falls more than this % below expected
export const FAIRNESS_THRESHOLD_PERCENT = 10;

export const JOB_STATUS = {
  FAIR: 'Fair',
  UNDERPAID: 'Possible Underpayment',
};

// Seed community benchmark averages (mirrors database/seed.sql and communityBenchmark.csv)
export const SEED_BENCHMARKS = [
  { gig_type: 'Cab', unit: 'per_km', average_rate: 9 },
  { gig_type: 'Food Delivery', unit: 'per_km', average_rate: 8 },
  { gig_type: 'Parcel Delivery', unit: 'per_km', average_rate: 8 },
  { gig_type: 'House Help', unit: 'per_hour', average_rate: 260 },
  { gig_type: 'Electrician', unit: 'per_hour', average_rate: 470 },
  { gig_type: 'Plumber', unit: 'per_hour', average_rate: 520 },
  { gig_type: 'Freelancer', unit: 'per_hour', average_rate: 650 },
];

// Map common frontend/alias labels to canonical gig_type values
export function normalizeGigType(input = '', role = '') {
  const val = String(input || '').trim();
  if (ALL_GIG_TYPES.includes(val)) return val;

  const lower = `${val} ${role}`.toLowerCase();
  if (lower.includes('cab') || lower.includes('auto') || lower.includes('ride') || lower.includes('taxi')) {
    return 'Cab';
  }
  if (lower.includes('parcel') || lower.includes('courier')) return 'Parcel Delivery';
  if (lower.includes('food') || lower.includes('delivery') || lower.includes('grocery')) {
    return 'Food Delivery';
  }
  if (lower.includes('house') || lower.includes('maid') || lower.includes('clean')) {
    return 'House Help';
  }
  if (lower.includes('electric')) return 'Electrician';
  if (lower.includes('plumb')) return 'Plumber';
  if (lower.includes('free')) return 'Freelancer';
  return 'Food Delivery';
}
