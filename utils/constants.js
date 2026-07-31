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

export const FATIGUE_LIMIT_HOURS = 8;

// A job is flagged as underpaid once actual payment falls more than this % below expected
export const FAIRNESS_THRESHOLD_PERCENT = 10;

export const JOB_STATUS = {
  FAIR: 'Fair',
  UNDERPAID: 'Possible Underpayment',
};