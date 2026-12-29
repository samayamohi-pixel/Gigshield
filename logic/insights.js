// Generates weekly statistics summarizing a worker's jobs, including week-over-week comparison
import { roundNumber } from '../utils/helpers.js';
import { JOB_STATUS } from '../utils/constants.js';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_MS = 24 * 60 * 60 * 1000;

export function generateWeeklyStats(jobs = []) {
  const now = new Date();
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

  const currentWeekEarnings = roundNumber(
    currentWeekJobs.reduce((sum, j) => sum + (Number(j.payment) || 0), 0)
  );
  const previousWeekEarnings = roundNumber(
    previousWeekJobs.reduce((sum, j) => sum + (Number(j.payment) || 0), 0)
  );
  const weekOverWeekPct =
    previousWeekEarnings > 0
      ? roundNumber(((currentWeekEarnings - previousWeekEarnings) / previousWeekEarnings) * 100, 1)
      : null;

  const totalEarnings = roundNumber(jobs.reduce((sum, j) => sum + (Number(j.payment) || 0), 0));
  const totalHoursWorked = roundNumber(
    jobs.reduce((sum, j) => sum + (Number(j.hours_worked) || 0), 0),
    1
  );
  const totalJobs = jobs.length;
  const underpaidJobs = jobs.filter((j) => j.status === JOB_STATUS.UNDERPAID).length;
  const totalShortfall = roundNumber(
    jobs.reduce((sum, j) => {
      const expected = Number(j.expected_payment) || 0;
      const actual = Number(j.payment) || 0;
      return expected > actual ? sum + (expected - actual) : sum;
    }, 0)
  );

  const platformBreakdown = jobs.reduce((acc, j) => {
    const platform = j.platform || 'Other';
    acc[platform] = roundNumber((acc[platform] || 0) + (Number(j.payment) || 0));
    return acc;
  }, {});

  const nightUnderpaid = jobs.filter(
    (j) => j.status === JOB_STATUS.UNDERPAID && j.time_of_day === 'Night'
  ).length;

  const dailyMap = new Map();
  for (const label of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
    dailyMap.set(label, 0);
  }
  for (const j of currentWeekJobs.length > 0 ? currentWeekJobs : jobs) {
    const d = j.date ? new Date(j.date) : null;
    if (!d || isNaN(d.getTime())) continue;
    const label = DAY_LABELS[d.getDay()];
    dailyMap.set(label, roundNumber((dailyMap.get(label) || 0) + (Number(j.payment) || 0)));
  }

  const weeklyEarnings = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({
    day,
    amount: dailyMap.get(day) || 0,
  }));

  const avgHourlyRate = totalHoursWorked > 0 ? roundNumber(totalEarnings / totalHoursWorked) : 0;

  return {
    totalEarnings,
    currentWeekEarnings,
    previousWeekEarnings,
    weekOverWeekPct,
    totalHoursWorked,
    totalJobs,
    underpaidJobs,
    totalShortfall,
    nightUnderpaid,
    avgHourlyRate,
    platformBreakdown,
    weeklyEarnings,
  };
}
