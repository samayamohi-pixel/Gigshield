// Generates weekly statistics summarizing a worker's jobs using one consistent local 7-day window
import { roundNumber } from '../utils/helpers.js';
import { JOB_STATUS } from '../utils/constants.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export function toLocalDateKey(input = new Date()) {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) return input;
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseLocalDate(key) {
  if (typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key)) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(key);
}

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
  const end = new Date(nowInput);
  end.setHours(23, 59, 59, 999);
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 6, 0, 0, 0, 0);
  const prevStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 7, 0, 0, 0, 0);

  const currentWeekJobs = [];
  const previousWeekJobs = [];
  for (const j of jobs) {
    const d = j.date ? parseLocalDate(j.date) : null;
    if (!d || isNaN(d.getTime())) continue;
    if (d >= start && d <= end) currentWeekJobs.push(j);
    else if (d >= prevStart && d < start) previousWeekJobs.push(j);
  }

  const weekly = summarizeBucket(currentWeekJobs);
  const previous = summarizeBucket(previousWeekJobs);
  const allTime = summarizeBucket(jobs);

  const weekOverWeekPct =
    previous.earnings > 0
      ? roundNumber(((weekly.earnings - previous.earnings) / previous.earnings) * 100, 1)
      : null;

  // Build chronological 7-day buckets matching the ACTUAL dates in [start .. end]
  const buckets = new Map();
  const weeklyEarnings = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = toLocalDateKey(d);
    const weekday = d.toLocaleDateString('en-IN', { weekday: 'short' });
    const fullLabel = d.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    const entry = { date: key, day: `${weekday} ${d.getDate()}`, fullLabel, amount: 0 };
    buckets.set(key, entry);
    weeklyEarnings.push(entry);
  }

  for (const j of currentWeekJobs) {
    const key = toLocalDateKey(j.date);
    const entry = buckets.get(key);
    if (entry) {
      entry.amount = roundNumber(entry.amount + (Number(j.payment) || 0));
    }
  }

  const periodLabel = `${formatShortDate(start)} – ${formatShortDate(end)}`;
  const previousPeriodEnd = new Date(start.getTime() - DAY_MS);
  const previousPeriodLabel = `${formatShortDate(prevStart)} – ${formatShortDate(previousPeriodEnd)}`;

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
