/**
 * GigShield client API helper.
 * Talks to the Express backend (VITE_API_URL or http://localhost:3000).
 * Seamlessly falls back to client-side localStorage + matching fairness/safety/fatigue
 * engines when the backend server isn't running (e.g. pure static preview).
 */
import {
  BASE_FARE,
  DISTANCE_RATES,
  HOURLY_RATES,
  SEED_BENCHMARKS,
  initialSeedJobs,
  savings as defaultSavings,
  user as defaultProfile,
  type CommunityBenchmark,
  type GigJob,
  type SavingsGoal,
  type TimeOfDay,
  type WorkerProfile,
} from "./mock-data";

export { BASE_FARE, DISTANCE_RATES, HOURLY_RATES, SEED_BENCHMARKS } from "./mock-data";

const envApiBase = (import.meta.env["VITE_API_URL"] as string | undefined)?.replace(/\/$/, "");
const API_BASE =
  envApiBase !== undefined && envApiBase !== ""
    ? envApiBase
    : typeof window !== "undefined" &&
        (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
      ? "http://localhost:3000"
      : "";

const STORAGE_JOBS_KEY = "gigshield_jobs_v1";
const STORAGE_SAVINGS_KEY = "gigshield_savings_v1";
const STORAGE_PROFILE_KEY = "gigshield_profile_v1";
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export type FairnessResult = {
  expectedPayment: number;
  difference: number;
  percentBelow: number;
  status: "Fair" | "Possible Underpayment";
};

export type SafetyResult = {
  area: string;
  matchedZone: string | null;
  timeOfDay: TimeOfDay;
  timeWindow: string;
  score: number;
  riskLevel: "Low" | "Moderate" | "High";
  lighting: string;
  traffic: string;
  summary: string;
  tips: string[];
};

export type DailyFatigueResult = {
  date: string;
  hoursWorked: number;
  streakDays: number;
  limitHours: number;
  level: "healthy" | "moderate" | "high";
  isFatigued: boolean;
  message: string | null;
};

export type WeeklyStats = {
  totalEarnings: number;
  currentWeekEarnings: number;
  previousWeekEarnings: number;
  weekOverWeekPct: number | null;
  totalHoursWorked: number;
  totalJobs: number;
  underpaidJobs: number;
  totalShortfall: number;
  nightUnderpaid: number;
  avgHourlyRate: number;
  platformBreakdown: Record<string, number>;
  weeklyEarnings: { day: string; amount: number }[];
};

export function isDistanceBasedGig(gigType: string) {
  return gigType in DISTANCE_RATES;
}

export function evaluateFairnessLocal(job: {
  gig_type: string;
  distance: number;
  hours_worked: number;
  payment: number;
}): FairnessResult {
  let expectedPayment = 0;
  if (job.gig_type in DISTANCE_RATES) {
    const rate = DISTANCE_RATES[job.gig_type] ?? 7;
    expectedPayment = job.distance > 0 ? Math.round(BASE_FARE + job.distance * rate) : 0;
  } else if (job.gig_type in HOURLY_RATES) {
    const rate = HOURLY_RATES[job.gig_type] ?? 250;
    expectedPayment = job.hours_worked > 0 ? Math.round(job.hours_worked * rate) : 0;
  }

  if (expectedPayment === 0) {
    return { expectedPayment: 0, difference: 0, percentBelow: 0, status: "Fair" };
  }
  const difference = Math.round((job.payment - expectedPayment) * 100) / 100;
  const percentBelow = Math.round(((expectedPayment - job.payment) / expectedPayment) * 1000) / 10;
  return {
    expectedPayment,
    difference,
    percentBelow: Math.max(0, percentBelow),
    status: percentBelow > 10 ? "Possible Underpayment" : "Fair",
  };
}

const LOCAL_AREA_PROFILES: Record<string, { baseScore: number; lighting: string; traffic: string; note: string }> = {
  indiranagar: { baseScore: 86, lighting: "Good", traffic: "Moderate", note: "Well-lit commercial & residential roads." },
  koramangala: { baseScore: 84, lighting: "Good", traffic: "High", note: "Busy dining hubs with active CCTV coverage." },
  "mg road": { baseScore: 85, lighting: "Good", traffic: "High", note: "High footfall and police patrolling corridors." },
  jayanagar: { baseScore: 88, lighting: "Good", traffic: "Moderate", note: "Calm residential grid with good street lighting." },
  whitefield: { baseScore: 72, lighting: "Mixed", traffic: "High", note: "Long arterial stretches with sparser lighting near tech park exits." },
  "electronic city": { baseScore: 66, lighting: "Patchy", traffic: "Moderate", note: "Isolated service roads late at night near flyovers." },
  hebbal: { baseScore: 70, lighting: "Mixed", traffic: "High", note: "Highway junctions and fast-moving night traffic." },
  marathahalli: { baseScore: 68, lighting: "Mixed", traffic: "High", note: "Congested outer ring road; caution on inner shortcuts." },
  andheri: { baseScore: 80, lighting: "Good", traffic: "High", note: "Active metro/station zone; watch out for dense traffic." },
  bandra: { baseScore: 86, lighting: "Good", traffic: "High", note: "Well-lit neighborhoods and steady pedestrian activity." },
  kurla: { baseScore: 64, lighting: "Patchy", traffic: "High", note: "Stay on main roads during late hours." },
  "connaught place": { baseScore: 85, lighting: "Good", traffic: "High", note: "Central area with strong police presence." },
  noida: { baseScore: 67, lighting: "Mixed", traffic: "Moderate", note: "Wide sector roads can feel empty after 10 PM." },
  gurgaon: { baseScore: 71, lighting: "Mixed", traffic: "High", note: "Prefer main expressway routes over dimly lit lanes at night." },
  gachibowli: { baseScore: 76, lighting: "Mixed", traffic: "Moderate", note: "Quieter stretches beyond the main junction after 10 PM." },
};

const TIME_MODS: Record<TimeOfDay, { delta: number; label: string }> = {
  Morning: { delta: 8, label: "Daylight (6 AM – 12 PM)" },
  Afternoon: { delta: 6, label: "Daylight (12 PM – 5 PM)" },
  Evening: { delta: -4, label: "Peak Dusk (5 PM – 9 PM)" },
  Night: { delta: -22, label: "Late Night (9 PM – 6 AM)" },
};

export function evaluateSafetyLocal(area: string, timeOfDay: TimeOfDay): SafetyResult {
  const lower = area.trim().toLowerCase();
  let profile = {
    baseScore: 75,
    lighting: "Mixed",
    traffic: "Moderate",
    note: "Proxy estimate based on general urban zone lighting and shift time.",
  };
  let matchedZone: string | null = null;
  for (const [k, v] of Object.entries(LOCAL_AREA_PROFILES)) {
    if (lower.includes(k)) {
      profile = v;
      matchedZone = k.replace(/\b\w/g, (c) => c.toUpperCase());
      break;
    }
  }
  const timeInfo = TIME_MODS[timeOfDay];
  const score = Math.max(25, Math.min(98, Math.round(profile.baseScore + timeInfo.delta)));
  const riskLevel: SafetyResult["riskLevel"] =
    score < 55 ? "High" : score < 75 ? "Moderate" : "Low";
  const tips: string[] = [];
  if (timeOfDay === "Night") {
    tips.push("Share your live location with a trusted contact before starting the trip.");
    tips.push("Stick to well-lit main roads even if shortcuts look shorter.");
  }
  if (riskLevel === "High") {
    tips.push("Keep the 'I Feel Unsafe' button handy and verify pickup/drop details first.");
  } else if (riskLevel === "Moderate") {
    tips.push("Keep phone battery above 30% and stay alert at quiet stops.");
  } else {
    tips.push("Conditions look favorable. Keep standard road safety precautions.");
  }
  return {
    area: area || "General Area",
    matchedZone,
    timeOfDay,
    timeWindow: timeInfo.label,
    score,
    riskLevel,
    lighting: profile.lighting,
    traffic: profile.traffic,
    summary: profile.note,
    tips,
  };
}

export function computeBenchmarksLocal(jobs: GigJob[]): CommunityBenchmark[] {
  return SEED_BENCHMARKS.map((seed) => {
    const isDist = isDistanceBasedGig(seed.gig_type);
    const matching = jobs.filter(
      (j) =>
        j.gig_type === seed.gig_type &&
        j.payment > 0 &&
        (isDist ? j.distance > 0 : j.hours_worked > 0),
    );
    const rates = matching.map((j) =>
      isDist ? Math.max(0, (j.payment - BASE_FARE) / j.distance) : j.payment / j.hours_worked,
    );
    const seedWeight = 5;
    const avg =
      Math.round(
        ((seed.seed_rate * seedWeight + rates.reduce((a, b) => a + b, 0)) /
          (seedWeight + rates.length)) *
          10,
      ) / 10;
    return { ...seed, average_rate: avg, sample_count: rates.length };
  });
}

export function computeStatsLocal(jobs: GigJob[]): WeeklyStats {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const now = new Date();
  now.setHours(23, 59, 59, 999);
  const currentStart = new Date(now.getTime() - 6 * DAY_MS);
  currentStart.setHours(0, 0, 0, 0);
  const prevStart = new Date(currentStart.getTime() - 7 * DAY_MS);

  const currentWeekJobs: GigJob[] = [];
  const previousWeekJobs: GigJob[] = [];
  for (const j of jobs) {
    const d = new Date(j.date);
    if (isNaN(d.getTime())) continue;
    if (d >= currentStart && d <= now) currentWeekJobs.push(j);
    else if (d >= prevStart && d < currentStart) previousWeekJobs.push(j);
  }

  const currentWeekEarnings = Math.round(currentWeekJobs.reduce((s, j) => s + j.payment, 0));
  const previousWeekEarnings = Math.round(previousWeekJobs.reduce((s, j) => s + j.payment, 0));
  const weekOverWeekPct =
    previousWeekEarnings > 0
      ? Math.round(((currentWeekEarnings - previousWeekEarnings) / previousWeekEarnings) * 1000) / 10
      : null;

  const totalEarnings = Math.round(jobs.reduce((s, j) => s + j.payment, 0));
  const totalHoursWorked = Math.round(jobs.reduce((s, j) => s + j.hours_worked, 0) * 10) / 10;
  const underpaidJobs = jobs.filter((j) => j.status === "Possible Underpayment").length;
  const totalShortfall = Math.round(
    jobs.reduce((s, j) => (j.expected_payment > j.payment ? s + (j.expected_payment - j.payment) : s), 0),
  );
  const nightUnderpaid = jobs.filter(
    (j) => j.status === "Possible Underpayment" && j.time_of_day === "Night",
  ).length;
  const platformBreakdown: Record<string, number> = {};
  const dayMap: Record<string, number> = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
  for (const j of jobs) {
    platformBreakdown[j.platform] = Math.round((platformBreakdown[j.platform] ?? 0) + j.payment);
  }
  for (const j of currentWeekJobs.length > 0 ? currentWeekJobs : jobs) {
    const d = new Date(j.date);
    if (!isNaN(d.getTime())) {
      const label = DAY_LABELS[d.getDay()] ?? "Mon";
      dayMap[label] = Math.round((dayMap[label] ?? 0) + j.payment);
    }
  }
  const weeklyEarnings = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => ({
    day,
    amount: dayMap[day] ?? 0,
  }));
  return {
    totalEarnings,
    currentWeekEarnings,
    previousWeekEarnings,
    weekOverWeekPct,
    totalHoursWorked,
    totalJobs: jobs.length,
    underpaidJobs,
    totalShortfall,
    nightUnderpaid,
    avgHourlyRate: totalHoursWorked > 0 ? Math.round(totalEarnings / totalHoursWorked) : 0,
    platformBreakdown,
    weeklyEarnings,
  };
}

export function computeDailyFatigueLocal(jobs: GigJob[], date?: string): DailyFatigueResult {
  const target = date ?? new Date().toISOString().slice(0, 10);
  const byDate = new Map<string, number>();
  for (const j of jobs) {
    const key = j.date.slice(0, 10);
    byDate.set(key, (byDate.get(key) ?? 0) + j.hours_worked);
  }
  const hoursWorked = Math.round((byDate.get(target) ?? 0) * 10) / 10;

  let streakDays = 0;
  const cursor = new Date(target);
  for (let i = 0; i < 14; i++) {
    const key = cursor.toISOString().slice(0, 10);
    if ((byDate.get(key) ?? 0) >= 6) {
      streakDays++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  const isFatigued = hoursWorked > 8 || streakDays >= 5;
  const level: DailyFatigueResult["level"] = isFatigued
    ? "high"
    : hoursWorked >= 6 || streakDays >= 3
      ? "moderate"
      : "healthy";

  let message: string | null = null;
  if (hoursWorked > 8) {
    message = `You have logged ${hoursWorked} hours today, exceeding the safe limit of 8 hours. Please take a break and hydrate.`;
  } else if (streakDays >= 5) {
    message = `You've worked long shifts for ${streakDays} consecutive days. Consider taking a rest day.`;
  } else if (hoursWorked >= 6) {
    message = `You've worked ${hoursWorked} hours today. Plan a short rest break soon.`;
  }

  return {
    date: target,
    hoursWorked,
    streakDays,
    limitHours: 8,
    level,
    isFatigued,
    message,
  };
}

function hydrateLocalJobs(): GigJob[] {
  if (typeof window === "undefined") {
    return initialSeedJobs.map((j) => {
      const f = evaluateFairnessLocal(j);
      const s = evaluateSafetyLocal(j.location, j.time_of_day);
      return { ...j, expected_payment: f.expectedPayment, status: f.status, safety_score: s.score };
    });
  }
  const raw = window.localStorage.getItem(STORAGE_JOBS_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as GigJob[];
    } catch {
      // fall through
    }
  }
  const seeded: GigJob[] = initialSeedJobs.map((j) => {
    const f = evaluateFairnessLocal(j);
    const s = evaluateSafetyLocal(j.location, j.time_of_day);
    return { ...j, expected_payment: f.expectedPayment, status: f.status, safety_score: s.score };
  });
  window.localStorage.setItem(STORAGE_JOBS_KEY, JSON.stringify(seeded));
  return seeded;
}

function saveLocalJobs(jobs: GigJob[]) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_JOBS_KEY, JSON.stringify(jobs));
  }
}

import { getCurrentSessionSync } from "./auth";

export async function apiFetch<T>(path: string, init?: RequestInit, timeoutMs = 15000): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const session = getCurrentSessionSync();
  const authHeaders: Record<string, string> = session?.accessToken
    ? { Authorization: `Bearer ${session.accessToken}` }
    : {};
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...authHeaders, ...(init?.headers ?? {}) },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

export async function checkBackendHealth(): Promise<{
  online: boolean;
  groqConfigured: boolean;
  supabaseConfigured: boolean;
  twilioConfigured: boolean;
  storage: string;
}> {
  try {
    const data = await apiFetch<{
      ok: boolean;
      groqConfigured: boolean;
      supabaseConfigured: boolean;
      twilioConfigured?: boolean;
      storage: string;
    }>("/api/health");
    return { online: data.ok, twilioConfigured: Boolean(data.twilioConfigured), ...data };
  } catch {
    return {
      online: false,
      groqConfigured: false,
      supabaseConfigured: false,
      twilioConfigured: false,
      storage: "browser-local-demo",
    };
  }
}

export async function fetchJobs(): Promise<{
  jobs: GigJob[];
  benchmarks: CommunityBenchmark[];
  source: "backend" | "local";
}> {
  try {
    const data = await apiFetch<{ success: boolean; jobs: GigJob[]; benchmarks: CommunityBenchmark[] }>(
      "/api/jobs",
    );
    if (data.success) return { jobs: data.jobs, benchmarks: data.benchmarks, source: "backend" };
  } catch {
    // fallback below
  }
  const jobs = hydrateLocalJobs();
  return { jobs, benchmarks: computeBenchmarksLocal(jobs), source: "local" };
}

export async function addJob(input: {
  platform: string;
  gig_type: string;
  role: string;
  payment: number;
  distance: number;
  hours_worked: number;
  date: string;
  time_of_day: TimeOfDay;
  location: string;
  notes?: string;
}): Promise<{
  job: GigJob;
  fairness: FairnessResult;
  safety: SafetyResult;
  dailyFatigue: DailyFatigueResult;
  source: "backend" | "local";
}> {
  try {
    const data = await apiFetch<{
      success: boolean;
      job: GigJob;
      fairness: FairnessResult;
      safety: SafetyResult;
      dailyFatigue: DailyFatigueResult;
    }>("/api/add-work", { method: "POST", body: JSON.stringify(input) });
    if (data.success) {
      return { ...data, source: "backend" };
    }
  } catch {
    // fallback to browser local store
  }

  const jobs = hydrateLocalJobs();
  const fairness = evaluateFairnessLocal(input);
  const safety = evaluateSafetyLocal(input.location, input.time_of_day);
  const benchmarks = computeBenchmarksLocal(jobs);
  const bench = benchmarks.find((b) => b.gig_type === input.gig_type);
  const communityAverage = bench
    ? Math.round(
        isDistanceBasedGig(input.gig_type)
          ? BASE_FARE + bench.average_rate * input.distance
          : bench.average_rate * input.hours_worked,
      )
    : undefined;

  const job: GigJob = {
    id: `local-${Date.now()}`,
    ...input,
    expected_payment: fairness.expectedPayment,
    community_average: communityAverage ?? null,
    safety_score: safety.score,
    status: fairness.status,
  };
  const updated = [job, ...jobs];
  saveLocalJobs(updated);
  return {
    job,
    fairness,
    safety,
    dailyFatigue: computeDailyFatigueLocal(updated, input.date),
    source: "local",
  };
}

export async function updateExistingJob(
  id: string,
  input: {
    platform: string;
    gig_type: string;
    role: string;
    payment: number;
    distance: number;
    hours_worked: number;
    date: string;
    time_of_day: TimeOfDay;
    location: string;
    notes?: string | undefined;
  },
): Promise<GigJob> {
  try {
    const data = await apiFetch<{ success: boolean; job: GigJob }>(`/api/jobs/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
    if (data.success && data.job) return data.job;
  } catch {
    // local fallback below
  }

  const jobs = hydrateLocalJobs();
  const fairness = evaluateFairnessLocal(input);
  const safety = evaluateSafetyLocal(input.location, input.time_of_day);
  const updatedList: GigJob[] = jobs.map((j) =>
    j.id === id
      ? {
          ...j,
          ...input,
          notes: input.notes ?? j.notes ?? "",
          expected_payment: fairness.expectedPayment,
          safety_score: safety.score,
          status: fairness.status,
        }
      : j,
  );
  saveLocalJobs(updatedList);
  const updated = updatedList.find((j) => j.id === id);
  if (!updated) throw new Error("Job not found");
  return updated;
}

export async function removeJob(id: string): Promise<void> {
  try {
    await apiFetch(`/api/jobs/${id}`, { method: "DELETE" });
    return;
  } catch {
    const jobs = hydrateLocalJobs().filter((j) => j.id !== id);
    saveLocalJobs(jobs);
  }
}

export async function fetchSavings(): Promise<SavingsGoal> {
  try {
    const data = await apiFetch<{ success: boolean; savings: SavingsGoal }>("/api/savings");
    if (data.success && data.savings) return data.savings;
  } catch {
    // fallback
  }
  if (typeof window !== "undefined") {
    const raw = window.localStorage.getItem(STORAGE_SAVINGS_KEY);
    if (raw) {
      try {
        return JSON.parse(raw) as SavingsGoal;
      } catch {
        // ignore
      }
    }
  }
  return defaultSavings;
}

export async function saveSavings(goal: SavingsGoal): Promise<SavingsGoal> {
  try {
    const data = await apiFetch<{ success: boolean; savings: SavingsGoal }>("/api/savings", {
      method: "POST",
      body: JSON.stringify(goal),
    });
    if (data.success && data.savings) return data.savings;
  } catch {
    // fallback
  }
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_SAVINGS_KEY, JSON.stringify(goal));
  }
  return goal;
}

export async function fetchProfile(): Promise<WorkerProfile> {
  try {
    const data = await apiFetch<{ success: boolean; profile: WorkerProfile }>("/api/profile");
    if (data.success && data.profile) return data.profile;
  } catch {
    // fallback
  }
  if (typeof window !== "undefined") {
    const raw = window.localStorage.getItem(STORAGE_PROFILE_KEY);
    if (raw) {
      try {
        return JSON.parse(raw) as WorkerProfile;
      } catch {
        // ignore
      }
    }
  }
  return defaultProfile;
}

export async function saveProfile(profile: WorkerProfile): Promise<WorkerProfile> {
  try {
    const data = await apiFetch<{ success: boolean; profile: WorkerProfile }>("/api/profile", {
      method: "PUT",
      body: JSON.stringify(profile),
    });
    if (data.success && data.profile) return data.profile;
  } catch {
    // fallback
  }
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
  }
  return profile;
}
