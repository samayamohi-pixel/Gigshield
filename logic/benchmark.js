// Compares a job's payment against the crowdsourced community benchmark rate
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

// Computes effective benchmark averages by blending seed baseline with logged community jobs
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
    // Give seed baseline a weight of 5 synthetic samples so small datasets stay stable
    const seedWeight = 5;
    const sumObserved = observedRates.reduce((acc, r) => acc + r, 0);
    const blendedRate = roundNumber(
      (seed.average_rate * seedWeight + sumObserved) / (seedWeight + sampleCount),
      1
    );

    return {
      gig_type: seed.gig_type,
      unit: seed.unit,
      seed_rate: seed.average_rate,
      average_rate: blendedRate,
      sample_count: sampleCount,
    };
  });
}

// Fetches the benchmark rate for this gig_type and compares it to what the worker earned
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
