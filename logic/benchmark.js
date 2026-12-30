// Compares a job's payment against seeded baseline + your logged jobs (transparent sample sources)
import { roundNumber } from '../utils/helpers.js';
import { getBenchmarkRate } from '../services/benchmarkService.js';
import { isSupabaseConfigured } from '../config/supabase.js';
import {
  BASE_FARE,
  DISTANCE_BASED_GIGS,
  JOB_STATUS,
  FAIRNESS_THRESHOLD_PERCENT,
  SEED_BENCHMARKS,
  normalizeGigType,
} from '../utils/constants.js';

function getSeedBenchmark(gigType) {
  return SEED_BENCHMARKS.find((b) => b.gig_type === gigType) || null;
}

// Clearly separates seeded reference rate from user's own logged jobs (no fake "crowdsourced" claim)
export function computeCommunityBenchmarks(allJobs = []) {
  return SEED_BENCHMARKS.map((seed) => {
    const isDistanceBased = DISTANCE_BASED_GIGS.includes(seed.gig_type);
    const relevant = allJobs.filter((j) => {
      const normalized = normalizeGigType(j.gig_type, j.role);
      if (normalized !== seed.gig_type) return false;
      const units = isDistanceBased ? Number(j.distance) || 0 : Number(j.hours_worked) || 0;
      return units > 0 && Number(j.payment) > 0;
    });

    const observedRates = relevant.map((j) => {
      if (isDistanceBased) {
        const km = Number(j.distance) || 1;
        return Math.max(0, (Number(j.payment) - BASE_FARE) / km);
      }
      return Number(j.payment) / (Number(j.hours_worked) || 1);
    });

    const sampleCount = observedRates.length;
    const sumObserved = observedRates.reduce((acc, r) => acc + r, 0);
    const loggedAverage = sampleCount > 0 ? roundNumber(sumObserved / sampleCount, 1) : null;

    // Only show blended rate when real logged jobs exist; otherwise show pure seed baseline
    const averageRate =
      sampleCount > 0
        ? roundNumber((seed.average_rate * 5 + sumObserved) / (5 + sampleCount), 1)
        : seed.average_rate;

    return {
      gig_type: seed.gig_type,
      unit: seed.unit,
      seed_rate: seed.average_rate,
      logged_average_rate: loggedAverage,
      average_rate: averageRate,
      sample_count: sampleCount,
      community_sample_count: 0, // No external community feed connected yet
      source: sampleCount > 0 ? 'seeded_plus_local' : 'seeded_only',
    };
  });
}

// Consistent with fairness.js: distance-based benchmarks include BASE_FARE + (rate * km)
export async function compareCommunityBenchmark(job, allJobs = []) {
  const gigType = normalizeGigType(job.gig_type, job.role);
  let benchmark = null;

  if (isSupabaseConfigured) {
    try {
      benchmark = await getBenchmarkRate(gigType);
    } catch {
      benchmark = null;
    }
  }

  if (!benchmark) {
    benchmark =
      computeCommunityBenchmarks(allJobs).find((b) => b.gig_type === gigType) ||
      getSeedBenchmark(gigType);
  }

  if (!benchmark) {
    return { communityAverage: null, difference: null, status: JOB_STATUS.FAIR };
  }

  const rate = Number(benchmark.average_rate) || 0;
  const isDistanceBased = DISTANCE_BASED_GIGS.includes(gigType);
  const unitsUsed = isDistanceBased ? Number(job.distance) || 0 : Number(job.hours_worked) || 0;

  if (unitsUsed <= 0) {
    return { communityAverage: null, difference: null, status: JOB_STATUS.FAIR };
  }

  const communityAverage = roundNumber(
    isDistanceBased ? BASE_FARE + rate * unitsUsed : rate * unitsUsed
  );
  const actual = Number(job.payment) || 0;
  const difference = roundNumber(actual - communityAverage);

  const percentBelow =
    communityAverage === 0 ? 0 : ((communityAverage - actual) / communityAverage) * 100;

  const status =
    percentBelow > FAIRNESS_THRESHOLD_PERCENT ? JOB_STATUS.UNDERPAID : JOB_STATUS.FAIR;

  return { communityAverage, difference, status, benchmarkRate: rate };
}
