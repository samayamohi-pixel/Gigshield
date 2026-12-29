// Generates weekly statistics summarizing a worker's jobs, to be passed to the AI module
import { roundNumber } from '../utils/helpers.js';
import { JOB_STATUS } from '../utils/constants.js';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function generateWeeklyStats(jobs = []) {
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
  for (const j of jobs) {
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
