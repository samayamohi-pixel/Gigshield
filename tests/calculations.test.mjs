import test from 'node:test';
import assert from 'node:assert/strict';

import { checkFairness, explainExpectedPayment } from '../logic/fairness.js';
import { generateWeeklyStats, toLocalDateKey } from '../logic/insights.js';
import { calculateSavingsPlan } from '../logic/savings.js';
import { computeCommunityBenchmarks } from '../logic/benchmark.js';
import { calculateRouteSafety } from '../logic/safety.js';
import { checkDailyFatigue } from '../logic/fatigue.js';

const fixedNow = new Date(2026, 11, 30, 12, 0, 0); // Wed 30 Dec 2026 (local)
const daysBefore = (n) => {
  const d = new Date(fixedNow);
  d.setDate(d.getDate() - n);
  return toLocalDateKey(d);
};

test('fairness: exact Swiggy and Uber demo examples + formula transparency', () => {
  const swiggyDetail = explainExpectedPayment({ gig_type: 'Food Delivery', distance: 22, hours_worked: 4 });
  assert.equal(swiggyDetail.basis, 'distance');
  assert.equal(swiggyDetail.expectedPayment, 194); // 40 + 22 * 7
  assert.equal(swiggyDetail.formulaLabel, '₹40 base + (22 km × ₹7/km) = ₹194');
  const swiggyRes = checkFairness({ gig_type: 'Food Delivery', distance: 22, hours_worked: 4, payment: 145 });
  assert.equal(swiggyRes.status, 'Possible Underpayment');
  assert.equal(swiggyRes.difference, -49);

  const uberRes = checkFairness({ gig_type: 'Cab', distance: 28, hours_worked: 4, payment: 210 });
  assert.equal(uberRes.expectedPayment, 264); // 40 + 28 * 8
  assert.equal(uberRes.status, 'Possible Underpayment');
  assert.equal(uberRes.difference, -54);

  // Combined shortfall = 49 + 54 = 103
  assert.equal(Math.abs(swiggyRes.difference) + Math.abs(uberRes.difference), 103);
});

test('fairness: hourly calculation and 10% threshold boundary', () => {
  const fair = checkFairness({ gig_type: 'Electrician', distance: 0, hours_worked: 3, payment: 1350 });
  assert.equal(fair.expectedPayment, 1350);
  assert.equal(fair.status, 'Fair');
  assert.equal(fair.basis, 'hourly');

  const exact10 = checkFairness({ gig_type: 'Plumber', distance: 0, hours_worked: 2, payment: 900 });
  assert.equal(exact10.status, 'Fair');
  const below10 = checkFairness({ gig_type: 'Plumber', distance: 0, hours_worked: 2, payment: 890 });
  assert.equal(below10.status, 'Possible Underpayment');
});

test('weekly totals & shortfall reconcile and daily chart buckets match 24–30 Dec 2026 (Thu–Wed)', () => {
  const jobs = [
    { platform: 'Swiggy', gig_type: 'Food Delivery', payment: 145, hours_worked: 4, date: daysBefore(0), status: 'Possible Underpayment', expected_payment: 194, time_of_day: 'Night' },
    { platform: 'Rapido', gig_type: 'Cab', payment: 420, hours_worked: 5, date: daysBefore(0), status: 'Fair', expected_payment: 296, time_of_day: 'Afternoon' },
    { platform: 'Uber', gig_type: 'Cab', payment: 210, hours_worked: 4, date: daysBefore(1), status: 'Possible Underpayment', expected_payment: 264, time_of_day: 'Night' },
    { platform: 'Zomato', gig_type: 'Food Delivery', payment: 680, hours_worked: 6, date: daysBefore(2), status: 'Fair', expected_payment: 446, time_of_day: 'Evening' },
    { platform: 'Blinkit', gig_type: 'Parcel Delivery', payment: 240, hours_worked: 3, date: daysBefore(3), status: 'Fair', expected_payment: 180, time_of_day: 'Morning' },
    { platform: 'Urban Company', gig_type: 'Electrician', payment: 1350, hours_worked: 3, date: daysBefore(4), status: 'Fair', expected_payment: 1350, time_of_day: 'Afternoon' },
    { platform: 'Swiggy', gig_type: 'Food Delivery', payment: 810, hours_worked: 7, date: daysBefore(5), status: 'Fair', expected_payment: 474, time_of_day: 'Evening' },
    // Prior week
    { platform: 'Swiggy', gig_type: 'Food Delivery', payment: 1450, hours_worked: 7, date: daysBefore(8), status: 'Fair', expected_payment: 670, time_of_day: 'Evening' },
    { platform: 'Uber', gig_type: 'Cab', payment: 1850, hours_worked: 8, date: daysBefore(10), status: 'Fair', expected_payment: 920, time_of_day: 'Afternoon' },
    { platform: 'Zomato', gig_type: 'Food Delivery', payment: 1090, hours_worked: 6, date: daysBefore(12), status: 'Fair', expected_payment: 586, time_of_day: 'Evening' },
  ];

  const stats = generateWeeklyStats(jobs, fixedNow);
  assert.equal(stats.currentWeekEarnings, 3855);
  assert.equal(stats.totalEarnings, 3855);
  assert.equal(stats.totalShortfall, 103);
  assert.equal(stats.totalHoursWorked, 32);
  assert.equal(stats.totalJobs, 7);
  assert.equal(stats.previousWeekEarnings, 4390);
  assert.equal(stats.allTime.totalEarnings, 8245);

  const weeklyPlatformSum = Object.values(stats.platformBreakdown).reduce((a, b) => a + b, 0);
  assert.equal(weeklyPlatformSum, 3855);

  // Verify chronological Thu 24 .. Wed 30 chart buckets (NOT Mon–Sun!)
  assert.equal(stats.weeklyEarnings.length, 7);
  assert.equal(stats.weeklyEarnings[0].date, '2026-12-24');
  assert.equal(stats.weeklyEarnings[6].date, '2026-12-30');
  assert.ok(stats.weeklyEarnings[0].day.startsWith('Thu'));
  assert.ok(stats.weeklyEarnings[6].day.startsWith('Wed'));
  const chartSum = stats.weeklyEarnings.reduce((a, b) => a + b.amount, 0);
  assert.equal(chartSum, 3855);
});

test('savings plan: ₹8,000 remaining at ₹578/wk (15% of ₹3,855) = 14 weeks', () => {
  const plan = calculateSavingsPlan({ goal_amount: 20000, current_saved: 12000 }, 3855);
  assert.equal(plan.remaining, 8000);
  assert.equal(plan.progressPercent, 60);
  assert.equal(plan.weeklyContribution, 578);
  assert.equal(plan.estimatedWeeksToGoal, 14);
  // Adding ₹200/wk (₹778/wk) -> ceil(8000 / 778) = 11 weeks
  assert.equal(Math.ceil(plan.remaining / (plan.weeklyContribution + 200)), 11);
});

test('benchmarks: honest seeded baseline vs logged samples', () => {
  const empty = computeCommunityBenchmarks([]);
  for (const row of empty) {
    assert.equal(row.sample_count, 0);
    assert.equal(row.community_sample_count, 0);
    assert.equal(row.logged_average_rate, null);
    assert.equal(row.source, 'seeded_only');
  }
  const withOne = computeCommunityBenchmarks([
    { gig_type: 'Food Delivery', distance: 10, payment: 140, hours_worked: 2 },
  ]);
  const fd = withOne.find((r) => r.gig_type === 'Food Delivery');
  assert.equal(fd.sample_count, 1);
  assert.equal(fd.logged_average_rate, 10);
  assert.equal(fd.source, 'seeded_plus_local');
});

test('route safety score recalculates when area or time of day changes', () => {
  const day = calculateRouteSafety('Indiranagar', 'Morning');
  const night = calculateRouteSafety('Electronic City', 'Night');
  assert.ok(day.score > night.score);
  assert.equal(day.riskLevel, 'Low');
  assert.equal(night.riskLevel, 'High');
});

test('fatigue detector: below (7.5h), at (8h), above (8.5h) threshold + local day rollover', () => {
  const today = daysBefore(0);
  const yesterday = daysBefore(1);

  assert.equal(checkDailyFatigue([{ date: today, hours_worked: 7.5 }], today).isFatigued, false);
  assert.equal(checkDailyFatigue([{ date: today, hours_worked: 8 }], today).isFatigued, false);
  assert.equal(checkDailyFatigue([{ date: today, hours_worked: 8.5 }], today).isFatigued, true);

  // Day rollover: 5h yesterday + 4h today must NOT combine into 9h fatigued!
  const splitAcrossDays = [
    { date: yesterday, hours_worked: 5 },
    { date: today, hours_worked: 4 },
  ];
  assert.equal(checkDailyFatigue(splitAcrossDays, today).hoursWorked, 4);
  assert.equal(checkDailyFatigue(splitAcrossDays, today).isFatigued, false);

  // 5-day long shift streak triggers burnout warning
  const streak = [0, 1, 2, 3, 4].map((d) => ({ date: daysBefore(d), hours_worked: 6 }));
  assert.equal(checkDailyFatigue(streak, today).streakDays, 5);
  assert.equal(checkDailyFatigue(streak, today).isFatigued, true);
});
