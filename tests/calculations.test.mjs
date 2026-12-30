import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { checkFairness, explainExpectedPayment } from "../logic/fairness.js";
import { generateWeeklyStats, toLocalDateKey } from "../logic/insights.js";
import { calculateSavingsPlan } from "../logic/savings.js";
import { computeCommunityBenchmarks } from "../logic/benchmark.js";
import { calculateRouteSafety } from "../logic/safety.js";
import { checkDailyFatigue } from "../logic/fatigue.js";
import { parseGigScreenshotText } from "../src/lib/ocr.ts";
import { buildChatFallback } from "../src/lib/ai-fallbacks.ts";

const fixedNow = new Date(2026, 11, 30, 12, 0, 0); // Wed 30 Dec 2026 (local)
const daysBefore = (n) => {
  const d = new Date(fixedNow);
  d.setDate(d.getDate() - n);
  return toLocalDateKey(d);
};

test("fairness: exact Swiggy and Uber demo examples + formula transparency", () => {
  const swiggyDetail = explainExpectedPayment({
    gig_type: "Food Delivery",
    distance: 22,
    hours_worked: 4,
  });
  assert.equal(swiggyDetail.basis, "distance");
  assert.equal(swiggyDetail.expectedPayment, 194); // 40 + 22 * 7
  assert.equal(swiggyDetail.formulaLabel, "₹40 base + (22 km × ₹7/km) = ₹194");
  const swiggyRes = checkFairness({
    gig_type: "Food Delivery",
    distance: 22,
    hours_worked: 4,
    payment: 145,
  });
  assert.equal(swiggyRes.status, "Possible Underpayment");
  assert.equal(swiggyRes.difference, -49);

  const uberRes = checkFairness({ gig_type: "Cab", distance: 28, hours_worked: 4, payment: 210 });
  assert.equal(uberRes.expectedPayment, 264); // 40 + 28 * 8
  assert.equal(uberRes.status, "Possible Underpayment");
  assert.equal(uberRes.difference, -54);

  // Combined shortfall = 49 + 54 = 103
  assert.equal(Math.abs(swiggyRes.difference) + Math.abs(uberRes.difference), 103);
});

test("fairness: hourly calculation, bonuses, missing input, and 10% threshold boundary", () => {
  const fair = checkFairness({ gig_type: "Electrician", distance: 0, hours_worked: 3, payment: 1350 });
  assert.equal(fair.expectedPayment, 1350);
  assert.equal(fair.status, "Fair");
  assert.equal(fair.basis, "hourly");

  // Parcel Delivery = 40 + km * 7
  assert.equal(
    checkFairness({ gig_type: "Parcel Delivery", distance: 20, hours_worked: 3, payment: 240 })
      .expectedPayment,
    180,
  );
  // Bonus / surge above expected is Fair
  const bonus = checkFairness({ gig_type: "Food Delivery", distance: 20, hours_worked: 2, payment: 300 });
  assert.equal(bonus.status, "Fair");
  assert.equal(bonus.percentBelow, 0);

  // Zero distance returns 0 expected (no division by zero)
  const missing = checkFairness({ gig_type: "Cab", distance: 0, hours_worked: 2, payment: 100 });
  assert.equal(missing.expectedPayment, 0);
  assert.equal(missing.status, "Fair");

  // Exact 10% below expected (900 vs 1000) is Fair; 11% below (890 vs 1000) is Possible Underpayment
  const exact10 = checkFairness({ gig_type: "Plumber", distance: 0, hours_worked: 2, payment: 900 });
  assert.equal(exact10.status, "Fair");
  const below10 = checkFairness({ gig_type: "Plumber", distance: 0, hours_worked: 2, payment: 890 });
  assert.equal(below10.status, "Possible Underpayment");
  // House Help ₹250/hr & Freelancer ₹600/hr
  assert.equal(
    checkFairness({ gig_type: "House Help", distance: 0, hours_worked: 4, payment: 1000 })
      .expectedPayment,
    1000,
  );
  assert.equal(
    checkFairness({ gig_type: "Freelancer", distance: 0, hours_worked: 2, payment: 1200 })
      .expectedPayment,
    1200,
  );
});

test("weekly totals & shortfall reconcile and daily chart buckets match 24–30 Dec 2026 (Thu–Wed)", () => {
  const jobs = [
    { platform: "Swiggy", gig_type: "Food Delivery", payment: 145, hours_worked: 4, date: daysBefore(0), status: "Possible Underpayment", expected_payment: 194, time_of_day: "Night" },
    { platform: "Rapido", gig_type: "Cab", payment: 420, hours_worked: 5, date: daysBefore(0), status: "Fair", expected_payment: 296, time_of_day: "Afternoon" },
    { platform: "Uber", gig_type: "Cab", payment: 210, hours_worked: 4, date: daysBefore(1), status: "Possible Underpayment", expected_payment: 264, time_of_day: "Night" },
    { platform: "Zomato", gig_type: "Food Delivery", payment: 680, hours_worked: 6, date: daysBefore(2), status: "Fair", expected_payment: 446, time_of_day: "Evening" },
    { platform: "Blinkit", gig_type: "Parcel Delivery", payment: 240, hours_worked: 3, date: daysBefore(3), status: "Fair", expected_payment: 180, time_of_day: "Morning" },
    { platform: "Urban Company", gig_type: "Electrician", payment: 1350, hours_worked: 3, date: daysBefore(4), status: "Fair", expected_payment: 1350, time_of_day: "Afternoon" },
    { platform: "Swiggy", gig_type: "Food Delivery", payment: 810, hours_worked: 7, date: daysBefore(5), status: "Fair", expected_payment: 474, time_of_day: "Evening" },
    // Prior week
    { platform: "Swiggy", gig_type: "Food Delivery", payment: 1450, hours_worked: 7, date: daysBefore(8), status: "Fair", expected_payment: 670, time_of_day: "Evening" },
    { platform: "Uber", gig_type: "Cab", payment: 1850, hours_worked: 8, date: daysBefore(10), status: "Fair", expected_payment: 920, time_of_day: "Afternoon" },
    { platform: "Zomato", gig_type: "Food Delivery", payment: 1090, hours_worked: 6, date: daysBefore(12), status: "Fair", expected_payment: 586, time_of_day: "Evening" },
  ];

  const stats = generateWeeklyStats(jobs, fixedNow);
  assert.equal(stats.currentWeekEarnings, 3855);
  assert.equal(stats.totalEarnings, 3855);
  assert.equal(stats.totalShortfall, 103);
  assert.equal(stats.totalHoursWorked, 32);
  assert.equal(stats.totalJobs, 7);
  assert.equal(stats.previousWeekEarnings, 4390);
  assert.equal(stats.allTime.totalEarnings, 8245);

  const p = stats.platformBreakdown;
  assert.equal(p["Urban Company"], 1350);
  assert.equal(p["Swiggy"], 955);
  assert.equal(p["Zomato"], 680);
  assert.equal(p["Rapido"], 420);
  assert.equal(p["Blinkit"], 240);
  assert.equal(p["Uber"], 210);
  assert.equal(Object.values(p).reduce((a, b) => a + b, 0), 3855);

  // Verify chronological Thu 24 .. Wed 30 chart buckets (NOT Mon–Sun!)
  assert.equal(stats.weeklyEarnings.length, 7);
  assert.equal(stats.weeklyEarnings[0].date, "2026-12-24");
  assert.equal(stats.weeklyEarnings[6].date, "2026-12-30");
  assert.ok(stats.weeklyEarnings[0].day.startsWith("Thu"));
  assert.ok(stats.weeklyEarnings[6].day.startsWith("Wed"));
  assert.equal(stats.weeklyEarnings.reduce((a, b) => a + b.amount, 0), 3855);
});

test("savings plan: ₹8,000 remaining at ₹578/wk (15% of ₹3,855) = 14 weeks; +₹200/wk = 11 weeks", () => {
  const plan = calculateSavingsPlan({ goal_amount: 20000, current_saved: 12000 }, 3855);
  assert.equal(plan.remaining, 8000);
  assert.equal(plan.progressPercent, 60);
  assert.equal(plan.weeklyContribution, 578);
  assert.equal(plan.estimatedWeeksToGoal, 14);
  assert.equal(Math.ceil(plan.remaining / (plan.weeklyContribution + 200)), 11);

  // Contribution update (+₹1000 deposit) updates remaining & timeline
  const deposited = calculateSavingsPlan({ goal_amount: 20000, current_saved: 13000 }, 3855);
  assert.equal(deposited.remaining, 7000);
  assert.equal(deposited.estimatedWeeksToGoal, 13);

  // Goal reached
  const done = calculateSavingsPlan({ goal_amount: 20000, current_saved: 20000 }, 3855);
  assert.equal(done.remaining, 0);
  assert.equal(done.progressPercent, 100);
  assert.equal(done.estimatedWeeksToGoal, 0);
});

test("benchmarks: honest seeded baseline vs logged samples (no fake crowdsourced count)", () => {
  const empty = computeCommunityBenchmarks([]);
  for (const row of empty) {
    assert.equal(row.sample_count, 0);
    assert.equal(row.community_sample_count, 0);
    assert.equal(row.logged_average_rate, null);
    assert.equal(row.source, "seeded_only");
  }
  const withOne = computeCommunityBenchmarks([
    { gig_type: "Food Delivery", distance: 10, payment: 140, hours_worked: 2 },
  ]);
  const fd = withOne.find((r) => r.gig_type === "Food Delivery");
  assert.equal(fd.sample_count, 1);
  assert.equal(fd.logged_average_rate, 10);
  assert.equal(fd.source, "seeded_plus_local");
});

test("route safety heuristic recalculates when area or time of day changes", () => {
  const day = calculateRouteSafety("Indiranagar", "Morning");
  const night = calculateRouteSafety("Electronic City", "Night");
  assert.ok(day.score > night.score);
  assert.equal(day.riskLevel, "Low");
  assert.equal(night.riskLevel, "High");
});

test("fatigue detector: below (7.5h), at (8h), above (8.5h) threshold + local timestamp rollover", () => {
  const today = daysBefore(0);
  const yesterday = daysBefore(1);

  assert.equal(checkDailyFatigue([{ date: today, hours_worked: 7.5 }], today).isFatigued, false);
  assert.equal(checkDailyFatigue([{ date: today, hours_worked: 8 }], today).isFatigued, false);
  assert.equal(checkDailyFatigue([{ date: today, hours_worked: 8.5 }], today).isFatigued, true);

  // Day rollover across late night & post-midnight local timestamps
  const lateNightTs = new Date(2026, 11, 29, 23, 30, 0).toISOString();
  const afterMidnightTs = new Date(2026, 11, 30, 0, 30, 0).toISOString();
  const splitAcrossDays = [
    { date: lateNightTs, hours_worked: 5 },
    { date: afterMidnightTs, hours_worked: 4 },
  ];
  assert.equal(checkDailyFatigue(splitAcrossDays, today).hoursWorked, 4);
  assert.equal(checkDailyFatigue(splitAcrossDays, today).isFatigued, false);
  assert.equal(checkDailyFatigue(splitAcrossDays, yesterday).hoursWorked, 5);

  // 5-day long shift streak triggers burnout warning
  const streak = [0, 1, 2, 3, 4].map((d) => ({ date: daysBefore(d), hours_worked: 6 }));
  assert.equal(checkDailyFatigue(streak, today).streakDays, 5);
  assert.equal(checkDailyFatigue(streak, today).isFatigued, true);
});

test("OCR parser handles Swiggy, Uber, Urban Company, empty, and noisy screenshots", () => {
  const swiggy = parseGigScreenshotText("Swiggy Partner\nTrip Payout: ₹145\nDistance: 22 km\nDuration: 4 hrs");
  assert.equal(swiggy.platform, "Swiggy");
  assert.equal(swiggy.gig_type, "Food Delivery");
  assert.equal(swiggy.payment, 145);
  assert.equal(swiggy.distance, 22);
  assert.equal(swiggy.hours_worked, 4);

  const uber = parseGigScreenshotText("Uber Driver Fare Rs. 210.50 | 28.4 kms | 90 min");
  assert.equal(uber.platform, "Uber");
  assert.equal(uber.gig_type, "Cab");
  assert.equal(uber.payment, 210.5);
  assert.equal(uber.distance, 28.4);
  assert.equal(uber.hours_worked, 1.5);

  const empty = parseGigScreenshotText("");
  assert.equal(empty.platform, undefined);
  assert.equal(empty.payment, undefined);
  assert.equal(empty.distance, undefined);

  const garbage = parseGigScreenshotText("random blurry photo ### @@@");
  assert.equal(garbage.payment, undefined);
  assert.equal(garbage.platform, undefined);
});

test("chat fallback: fare without distance computes breakeven km and rate-limit notice is honest", () => {
  const fareReply = buildChatFallback("fareNoDistance", "en", {
    gigType: "Cab",
    rate: 8,
    paid: 120,
    breakevenKm: 10,
  });
  assert.ok(fareReply.includes("₹40 base + ₹8/km"));
  assert.ok(fareReply.includes("10 km"));
  assert.ok(fareReply.includes("₹120"));

  const rlReply = buildChatFallback("general", "en", { message: "hi", rateLimited: true });
  assert.ok(rlReply.includes("daily rate limit"));
  assert.ok(!rlReply.includes("no live AI connected"));
});

test("localization: all 5 languages have identical keys and zero mixed-script characters", () => {
  const i18nSrc = fs.readFileSync(new URL("../src/lib/i18n.tsx", import.meta.url), "utf8");
  const scripts = {
    hi: /[\u0900-\u097F]/,
    te: /[\u0C00-\u0C7F]/,
    ta: /[\u0B80-\u0BFF]/,
    kn: /[\u0C80-\u0CFF]/,
  };

  for (const file of ["../src/lib/i18n.tsx", "../src/lib/ai-fallbacks.ts"]) {
    const src = fs.readFileSync(new URL(file, import.meta.url), "utf8");
    const lines = src.split("\n");
    let cur = null;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^\s+(en|hi|te|ta|kn):\s*(?:[\{`"]|hasBk)/);
      if (m) cur = m[1];
      if (cur && cur !== "en") {
        for (const [sc, re] of Object.entries(scripts)) {
          if (sc !== cur) {
            assert.equal(
              re.test(lines[i]),
              false,
              `Mixed script (${sc} inside ${cur}) at ${file}:${i + 1}: ${lines[i].trim()}`,
            );
          }
        }
      }
    }
  }

  // Extract keys per language block from i18n.tsx
  const blocks = {};
  for (const lang of ["en", "hi", "te", "ta", "kn"]) {
    const startRe = new RegExp(`\\n\\s+${lang}:\\s*\\{`);
    const match = i18nSrc.match(startRe);
    assert.ok(match, `Missing ${lang} dictionary block`);
    const rest = i18nSrc.slice(match.index + match[0].length);
    const endIdx = rest.search(/\n\s+\},/);
    const body = rest.slice(0, endIdx);
    const keys = [...body.matchAll(/"([^"]+)":\s*"([^"]*)"/g)];
    blocks[lang] = new Map(keys.map((m) => [m[1], m[2]]));
  }

  const enKeys = [...blocks.en.keys()].sort();
  assert.ok(enKeys.length > 150, "Expected comprehensive translation keys");
  for (const lang of ["hi", "te", "ta", "kn"]) {
    const langKeys = [...blocks[lang].keys()].sort();
    assert.deepEqual(langKeys, enKeys, `Key mismatch in ${lang}`);
    for (const [k, v] of blocks[lang].entries()) {
      assert.ok(v.trim().length > 0, `Empty value for ${lang}.${k}`);
    }
  }
});
