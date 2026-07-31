// Compares a job's payment against the crowdsourced community benchmark rate
import { roundNumber } from '../utils/helpers.js';
import { getBenchmarkRate } from '../services/benchmarkService.js';
import { DISTANCE_BASED_GIGS, JOB_STATUS, FAIRNESS_THRESHOLD_PERCENT } from '../utils/constants.js';

// Fetches the benchmark rate for this gig_type and compares it to what the worker earned
export async function compareCommunityBenchmark(job) {
  const benchmark = await getBenchmarkRate(job.gig_type);

  if (!benchmark) {
    return { communityAverage: null, difference: null, status: JOB_STATUS.FAIR };
  }

  const rate = Number(benchmark.average_rate) || 0;
  const isDistanceBased = DISTANCE_BASED_GIGS.includes(job.gig_type);
  const unitsUsed = isDistanceBased ? Number(job.distance) || 0 : Number(job.hours_worked) || 0;

  const communityAverage = roundNumber(rate * unitsUsed);
  const actual = Number(job.payment) || 0;
  const difference = roundNumber(actual - communityAverage);

  const percentBelow =
    communityAverage === 0 ? 0 : ((communityAverage - actual) / communityAverage) * 100;

  const status =
    percentBelow > FAIRNESS_THRESHOLD_PERCENT ? JOB_STATUS.UNDERPAID : JOB_STATUS.FAIR;

  return { communityAverage, difference, status };
}