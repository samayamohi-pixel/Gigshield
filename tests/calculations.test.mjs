import test from 'node:test';
import assert from 'node:assert/strict';

import { checkFairness, explainExpectedPayment } from '../logic/fairness.js';
import { generateWeeklyStats } from '../logic/insights.js';
import { calculateSavingsPlan } from '../logic/savings.js';
import { computeCommunityBenchmarks } from '../logic/benchmark.js';
import { calculateRouteSafety } from '../logic/safety.js';
import { checkDailyFatigue } from '../logic/fatigue.js';

const fixedNow = new Date('2026-12-30T12:00:00Z');
const daysBefore = (n) => {
  const d = new Date(fixedNow);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};

test('fairness: distance-based calculation and formula transparency', () => {
  const detail = explainExpectedPayment({ gig_type: 'Food Delivery', distance: 22, hours_worked: 4 });
  assert.equal(detail.basis, 'distance');
  assert.equal(detail.expectedPayment, 194); // 40 + 22 * 7
  assert.equal(detail.formulaLabel, '₹40 base + (22 km × ₹7/km) = ₹194');

  const res = checkFairness({ gig_type: 'Food Delivery', distance: 22, hours_worked: 4, payment: 145 });
  assert.equal(res.status, 'Possible Underpayment');
  assert.equal(res.difference, -49);
});

test('fairness: hourly calculation and 10% threshold boundary', () => {
  const fair = checkFairness({ gig_type: 'Electrician', distance: 0, hours_worked: 3, payment: 1350 });
  assert.equal(fair.expectedPayment, 1350); // 3 * 450
  assert.equal(fair.status, 'Fair');
  assert.equal(fair.basis, 'hourly');

  // Exactly 10% below expected (900 of 1000) should stay Fair; >10% below should flag
  const exact10 = checkFairness({ gig_type: 'Plumber', distance: 0, hours_worked: 2, payment: 900 });
  assert.equal(exact10.status, 'Fair');
  const below10 = checkFairness({ gig_type: 'Plumber', distance: 0, hours_worked: 2, payment: 890 });
  assert.equal(below10.status, 'Possible Underpayment');
});

test('weekly totals reconcile EXACTLY with platform breakdown (no ₹3,855 vs ₹8,245 mismatch)', () => {
  const jobs = [
    { platform: 'Swiggy', gig_type: 'Food Delivery', payment: 145, hours_worked: 4, date: daysBefore(0), status: 'Possible Underpayment', expected_payment: 194, time_of_day: 'Night' },
    { platform: 'Rapido', gig_type: 'Cab', payment: 420, hours_worked: 5, date: daysBefore(0), status: 'Fair', expected_payment: 296, time_of_day: 'Afternoon' },
    { platform: 'Uber', gig_type: 'Cab', payment: 210, hours_worked: 4, date: daysBefore(1), status: 'Possible Underpayment', expected_payment: 264, time_of_day: 'Night' },
    { platform: 'Zomato', gig_type: 'Food Delivery', payment: 680, hours_worked: 6, date: daysBefore(2), status: 'Fair', expected_payment: 446, time_of_day: 'Evening' },
    { platform: 'Blinkit', gig_type: 'Parcel Delivery', payment: 240, hours_worked: 3, date: daysBefore(3), status: 'Fair', expected_payment: 180, time_of_day: 'Morning' },
    { platform: 'Urban Company', gig_type: 'Electrician', payment: 1350, hours_worked: 3, date: daysBefore(4), status: 'Fair', expected_payment: 1350, time_of_day: 'Afternoon' },
    { platform: 'Swiggy', gig_type: 'Food Delivery', payment: 810, hours_worked: 7, date: daysBefore(5), status: 'Fair', expected_payment: 474, time_of_day: 'Evening' },
    // Previous week jobs (must NOT inflate current week platformBreakdown!)
    { platform: 'Swiggy', gig_type: 'Food Delivery', payment: 1450, hours_worked: 7, date: daysBefore(8), status: 'Fair', expected_payment: 670, time_of_day: 'Evening' },
    { platform: 'Uber', gig_type: 'Cab', payment: 1850, hours_worked: 8, date: daysBefore(10), status: 'Fair', expected_payment: 920, time_of_day: 'Afternoon' },
    { platform: 'Zomato', gig_type: 'Food Delivery', payment: 1090, hours_worked: 6, date: daysBefore(12), status: 'Fair', expected_payment: 586, time_of_day: 'Evening' },
  ];

  const stats = generateWeeklyStats(jobs, fixedNow);
  assert.equal(stats.currentWeekEarnings, 3855);
  assert.equal(stats.totalEarnings, 3855);
  assert.equal(stats.previousWeekEarnings, 4390);
  assert.equal(stats.allTime.totalEarnings, 8245);

  const weeklyPlatformSum = Object.values(stats.platformBreakdown).reduce((a, b) => a + b, 0);
  assert.equal(weeklyPlatformSum, stats.currentWeekEarnings);

  const allTimePlatformSum = Object.values(stats.allTime.platformBreakdown).reduce((a, b) => a + b, 0);
  assert.equal(allTimePlatformSum, stats.allTime.totalEarnings);
});

test('savings plan: consistent weekly contribution and weeks remaining', () => {
  const plan = calculateSavingsPlan({ goal_amount: 20000, current_saved: 12000 }, 3855);
  assert.equal(plan.remaining, 8000);
  assert.equal(plan.progressPercent, 60);
  assert.equal(plan.weeklyContribution, 578); // round(3855 * 0.15)
  assert.equal(plan.estimatedWeeksToGoal, 14); // ceil(8000 / 578)
});

test('benchmarks: distinguishes seeded baseline from logged samples (zero fake crowdsourced count)', () => {
  const empty = computeCommunityBenchmarks([]);
  for (const row of empty) {
    assert.equal(row.sample_count, 0);
    assert.equal(row.community_sample_count, 0);
    assert.equal(row.logged_average_rate, null);
    assert.equal(row.source, 'seeded_only');
    assert.equal(row.average_rate, row.seed_rate);
  }

  const withOne = computeCommunityBenchmarks([
    { gig_type: 'Food Delivery', distance: 10, payment: 140, hours_worked: 2 },
  ]);
  const fd = withOne.find((r) => r.gig_type === 'Food Delivery');
  assert.equal(fd.sample_count, 1);
  assert.equal(fd.logged_average_rate, 10); // (140 - 40) / 10
  assert.equal(fd.source, 'seeded_plus_local');
});

test('route safety score recalculates when area or time of day changes', () => {
  const day = calculateRouteSafety('Indiranagar', 'Morning');
  const night = calculateRouteSafety('Electronic City', 'Night');
  assert.ok(day.score > night.score);
  assert.equal(day.riskLevel, 'Low');
  assert.equal(night.riskLevel, 'High');
});

test('fatigue detector flags >8 hours in a day and 5-day long shift streaks', () => {
  const sameDay = [
    { date: daysBefore(0), hours_worked: 5 },
    { date: daysBefore(0), hours_worked: 4 },
  ];
  const high = checkDailyFatigue(sameDay, daysBefore(0));
  assert.equal(high.hoursWorked, 9);
  assert.equal(high.isFatigued, true);

  const streak = [0, 1, 2, 3, 4].map((d) => ({ date: daysBefore(d), hours_worked: 6 }));
  const streakRes = checkDailyFatigue(streak, daysBefore(0));
  assert.equal(streakRes.streakDays, 5);
  assert.equal(streakRes.isFatigued, true);
});
