// Generates weekly statistics summarizing a worker's jobs using one consistent 7-day window
import { roundNumber } from '../utils/helpers.js';
import { JOB_STATUS } from '../utils/constants.js';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_MS = 24 * 60 * 60 * 1000;

function formatShortDate(d) {
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function summarizeBucket(bucket = []) {
  const earnings = roundNumber(bucket.reduce((sum, j) => sum + (Number(j.payment) || 0), 0));
  const hours = roundNumber(bucket.reduce((sum, j) => sum + (Number(j.hours_worked) || 0), 0), 1);
  const underpaidJobs = bucket.filter((j) => j.status === JOB_STATUS.UNDERPAID).length;
  const shortfall = roundNumber(
    bucket.reduce((sum, j) => {
      const expected = Number(j.expected_payment) || 0;
      const actual = Number(j.payment) || 0;
      return expected > actual ? sum + (expected - actual) : sum;
    }, 0)
  );
  const nightUnderpaid = bucket.filter(
    (j) => j.status === JOB_STATUS.UNDERPAID && j.time_of_day === 'Night'
  ).length;
  const platformBreakdown = bucket.reduce((acc, j) => {
    const platform = j.platform || 'Other';
    acc[platform] = roundNumber((acc[platform] || 0) + (Number(j.payment) || 0));
    return acc;
  }, {});

  return {
    earnings,
    hours,
    jobsCount: bucket.length,
    underpaidJobs,
    shortfall,
    nightUnderpaid,
    avgHourlyRate: hours > 0 ? roundNumber(earnings / hours) : 0,
    platformBreakdown,
  };
}

export function generateWeeklyStats(jobs = [], nowInput = new Date()) {
  const now = new Date(nowInput);
  now.setHours(23, 59, 59, 999);
  const currentStart = new Date(now.getTime() - 6 * DAY_MS);
  currentStart.setHours(0, 0, 0, 0);
  const prevStart = new Date(currentStart.getTime() - 7 * DAY_MS);

  const currentWeekJobs = [];
  const previousWeekJobs = [];
  for (const j of jobs) {
    const d = j.date ? new Date(j.date) : null;
    if (!d || isNaN(d.getTime())) continue;
    if (d >= currentStart && d <= now) currentWeekJobs.push(j);
    else if (d >= prevStart && d < currentStart) previousWeekJobs.push(j);
  }

  const weekly = summarizeBucket(currentWeekJobs);
  const previous = summarizeBucket(previousWeekJobs);
  const allTime = summarizeBucket(jobs);

  const weekOverWeekPct =
    previous.earnings > 0
      ? roundNumber(((weekly.earnings - previous.earnings) / previous.earnings) * 100, 1)
      : null;

  const dailyMap = new Map();
  for (const label of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
    dailyMap.set(label, 0);
  }
  for (const j of currentWeekJobs) {
    const d = j.date ? new Date(j.date) : null;
    if (!d || isNaN(d.getTime())) continue;
    const label = DAY_LABELS[d.getDay()];
    dailyMap.set(label, roundNumber((dailyMap.get(label) || 0) + (Number(j.payment) || 0)));
  }

  const weeklyEarnings = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({
    day,
    amount: dailyMap.get(day) || 0,
  }));

  const periodLabel = `${formatShortDate(currentStart)} – ${formatShortDate(now)}`;
  const previousPeriodEnd = new Date(currentStart.getTime() - DAY_MS);
  const previousPeriodLabel = `${formatShortDate(prevStart)} – ${formatShortDate(previousPeriodEnd)}`;

  // Default top-level metrics all use the exact SAME 7-day window so totals always reconcile
  return {
    periodLabel,
    previousPeriodLabel,
    totalEarnings: weekly.earnings,
    currentWeekEarnings: weekly.earnings,
    previousWeekEarnings: previous.earnings,
    weekOverWeekPct,
    totalHoursWorked: weekly.hours,
    totalJobs: weekly.jobsCount,
    underpaidJobs: weekly.underpaidJobs,
    totalShortfall: weekly.shortfall,
    nightUnderpaid: weekly.nightUnderpaid,
    avgHourlyRate: weekly.avgHourlyRate,
    platformBreakdown: weekly.platformBreakdown,
    weeklyEarnings,
    allTime: {
      totalEarnings: allTime.earnings,
      totalHoursWorked: allTime.hours,
      totalJobs: allTime.jobsCount,
      underpaidJobs: allTime.underpaidJobs,
      totalShortfall: allTime.shortfall,
      nightUnderpaid: allTime.nightUnderpaid,
      avgHourlyRate: allTime.avgHourlyRate,
      platformBreakdown: allTime.platformBreakdown,
    },
  };
}
