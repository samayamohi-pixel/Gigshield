// Generates weekly statistics summarizing a worker's jobs, to be passed to the AI module
import { roundNumber } from '../utils/helpers.js';
import { JOB_STATUS } from '../utils/constants.js';

export function generateWeeklyStats(jobs = []) {
  const totalEarnings = roundNumber(jobs.reduce((sum, j) => sum + (Number(j.payment) || 0), 0));
  const totalHoursWorked = roundNumber(
    jobs.reduce((sum, j) => sum + (Number(j.hours_worked) || 0), 0)
  );
  const totalJobs = jobs.length;
  const underpaidJobs = jobs.filter((j) => j.status === JOB_STATUS.UNDERPAID).length;

  const platformBreakdown = jobs.reduce((acc, j) => {
    const platform = j.platform || 'Unknown';
    acc[platform] = roundNumber((acc[platform] || 0) + (Number(j.payment) || 0));
    return acc;
  }, {});

  return {
    totalEarnings,
    totalHoursWorked,
    totalJobs,
    underpaidJobs,
    platformBreakdown,
  };
}