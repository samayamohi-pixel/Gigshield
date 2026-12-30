/**
 * GigShield AI layer.
 * Calls /api/* backed by Groq AI with a crisp timeout.
 * Falls back cleanly to explicit per-language deterministic responses (never labeled as AI).
 */
import { apiFetch, evaluateFairnessLocal, toLocalDateKey } from "./api";
import type { WeeklyStats } from "./api";
import type { GigJob } from "./mock-data";
import {
  ASSISTANT_WELCOME,
  SUGGESTED_PROMPTS,
  buildChatFallback,
  buildComplaintFallback,
  buildFatigueFallback,
  buildSavingsFallback,
  buildUnsafeAlertFallback,
  buildUnsafeReportFallback,
  buildWeeklyInsightFallback,
  normalizeLang,
} from "./ai-fallbacks";

export type ChatMessage = { role: "user" | "assistant"; content: string };

const AI_TIMEOUT_MS = 6000;

export const suggestedPrompts = SUGGESTED_PROMPTS.en;

export function getSuggestedPrompts(language = "en"): string[] {
  return SUGGESTED_PROMPTS[normalizeLang(language)];
}

export function getAssistantWelcome(language = "en"): string {
  return ASSISTANT_WELCOME[normalizeLang(language)];
}

export async function askAssistant(
  message: string,
  history: ChatMessage[] = [],
  context: Record<string, unknown> = {},
  language = "en",
): Promise<{ reply: string; provider: string }> {
  const lang = normalizeLang(language);
  let rateLimited = false;
  try {
    const data = await apiFetch<{ success: boolean; reply: string; provider: string }>(
      "/api/chat",
      {
        method: "POST",
        body: JSON.stringify({ message, history, context, language: lang }),
      },
      AI_TIMEOUT_MS,
    );
    if (data.success && data.provider === "groq" && data.reply) {
      return { reply: data.reply, provider: "groq" };
    }
  } catch (err) {
    if (err instanceof Error && /429|rate.?limit/i.test(err.message)) {
      rateLimited = true;
    }
  }

  const q = message.toLowerCase();
  const kmMatch = q.match(/(\d+(?:\.\d+)?)\s*km/);
  const payMatch =
    q.match(/₹\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:rs|rupee|payout)/i) ??
    q.match(/\bfor\s+(\d+(?:\.\d+)?)\b/i);

  const isRide =
    q.includes("cab") ||
    q.includes("uber") ||
    q.includes("ola") ||
    q.includes("rapido") ||
    q.includes("bike taxi") ||
    q.includes("auto") ||
    q.includes("rode") ||
    q.includes("ride");
  const isDelivery = q.includes("swiggy") || q.includes("zomato") || q.includes("blinkit") || q.includes("delivery");
  const isFareQuestion =
    q.includes("fair") ||
    q.includes("overpaid") ||
    q.includes("underpaid") ||
    q.includes("fare") ||
    q.includes("payout") ||
    isRide ||
    isDelivery;

  if (kmMatch && payMatch) {
    const km = Number(kmMatch[1]);
    const paid = Number(payMatch[1] ?? payMatch[2]);
    const gigType = isRide ? "Cab" : "Food Delivery";
    const result = evaluateFairnessLocal({
      gig_type: gigType,
      distance: km,
      hours_worked: 0,
      payment: paid,
    });
    return {
      provider: rateLimited ? "rate-limited" : "local-fallback",
      reply: buildChatFallback("fare", lang, {
        km,
        gigType,
        expected: result.expectedPayment,
        paid,
        diff: result.difference,
        status: result.status,
      }),
    };
  }
  if (isFareQuestion) {
    const gigType = isRide ? "Cab" : "Food Delivery";
    const rate = isRide ? 8 : 7;
    const paid = payMatch ? Number(payMatch[1] ?? payMatch[2]) : undefined;
    const breakevenKm =
      paid !== undefined && paid > 40 ? Math.round(((paid - 40) / rate) * 10) / 10 : undefined;
    return {
      provider: rateLimited ? "rate-limited" : "local-fallback",
      reply: buildChatFallback("fareNoDistance", lang, {
        gigType,
        rate,
        ...(paid !== undefined ? { paid } : {}),
        ...(breakevenKm !== undefined ? { breakevenKm } : {}),
      }),
    };
  }
  if (
    q.includes("right") ||
    q.includes("law") ||
    q.includes("welfare") ||
    q.includes("अधिकार") ||
    q.includes("హక్కు") ||
    q.includes("உரிமை") ||
    q.includes("ಹಕ್ಕು")
  ) {
    return { provider: rateLimited ? "rate-limited" : "local-fallback", reply: buildChatFallback("rights", lang) };
  }
  if (
    q.includes("complain") ||
    q.includes("dispute") ||
    q.includes("शिकायत") ||
    q.includes("ఫిర్యాదు") ||
    q.includes("புகார்") ||
    q.includes("ದೂರು")
  ) {
    return { provider: rateLimited ? "rate-limited" : "local-fallback", reply: buildChatFallback("complaint", lang) };
  }
  if (
    q.includes("save") ||
    q.includes("goal") ||
    q.includes("बचत") ||
    q.includes("పొదుపు") ||
    q.includes("சேமி") ||
    q.includes("ಉಳಿತಾಯ")
  ) {
    return { provider: rateLimited ? "rate-limited" : "local-fallback", reply: buildChatFallback("savings", lang) };
  }
  if (
    q.includes("unsafe") ||
    q.includes("danger") ||
    q.includes("night") ||
    q.includes("असुरक्षित") ||
    q.includes("అసురక్షిత") ||
    q.includes("பாதுகாப்பற்ற") ||
    q.includes("ಅಸುರಕ್ಷಿತ")
  ) {
    return { provider: rateLimited ? "rate-limited" : "local-fallback", reply: buildChatFallback("safety", lang) };
  }
  return {
    provider: rateLimited ? "rate-limited" : "local-fallback",
    reply: buildChatFallback("general", lang, { message, rateLimited }),
  };
}

export async function generateWeeklyInsights(
  jobs: GigJob[],
  stats: WeeklyStats,
  language = "en",
): Promise<{ text: string; provider: string }> {
  const lang = normalizeLang(language);
  const summaryStats = {
    periodLabel: stats.periodLabel,
    previousPeriodLabel: stats.previousPeriodLabel,
    currentWeekEarnings: stats.currentWeekEarnings,
    previousWeekEarnings: stats.previousWeekEarnings,
    weekOverWeekPct: stats.weekOverWeekPct,
    totalJobs: stats.totalJobs,
    totalHoursWorked: stats.totalHoursWorked,
    underpaidJobs: stats.underpaidJobs,
    totalShortfall: stats.totalShortfall,
    nightUnderpaid: stats.nightUnderpaid,
    platformBreakdown: stats.platformBreakdown,
  };
  try {
    const data = await apiFetch<{ success: boolean; insights: string; provider: string }>(
      "/api/insights",
      { method: "POST", body: JSON.stringify({ jobs, stats: summaryStats, language: lang }) },
      AI_TIMEOUT_MS,
    );
    if (data.success && data.provider === "groq" && data.insights) {
      return { text: data.insights, provider: "groq" };
    }
  } catch {
    // deterministic fallback below
  }

  const topPlatform = Object.entries(stats.platformBreakdown).sort((a, b) => b[1] - a[1])[0];
  return {
    provider: "local-fallback",
    text: buildWeeklyInsightFallback(lang, {
      periodLabel: stats.periodLabel,
      totalEarnings: stats.currentWeekEarnings,
      ...(topPlatform ? { topPlatform } : {}),
      weekOverWeekPct: stats.weekOverWeekPct,
      previousEarnings: stats.previousWeekEarnings,
      underpaidJobs: stats.underpaidJobs,
      totalShortfall: stats.totalShortfall,
      nightUnderpaid: stats.nightUnderpaid,
    }),
  };
}

export async function generateComplaint(input: {
  platform: string;
  date?: string;
  gigType?: string;
  actualFare?: string | number;
  expectedFare?: string | number;
  distance?: string | number;
  hoursWorked?: string | number;
  type: string;
  description: string;
  notes?: string;
  workerName?: string;
  language?: string;
}): Promise<{ text: string; provider: string }> {
  const lang = normalizeLang(input.language);
  try {
    const data = await apiFetch<{ success: boolean; message: string; provider?: string }>(
      "/api/complaint",
      {
        method: "POST",
        body: JSON.stringify({ ...input, language: lang }),
      },
      AI_TIMEOUT_MS,
    );
    if (data.success && data.provider === "groq" && data.message) {
      return { text: data.message, provider: "groq" };
    }
  } catch {
    // deterministic template fallback below
  }

  const date = input.date || toLocalDateKey();
  const actualNum = input.actualFare !== undefined && input.actualFare !== "" ? Number(input.actualFare) : null;
  const expectedNum =
    input.expectedFare !== undefined && input.expectedFare !== "" ? Number(input.expectedFare) : null;
  const diff =
    expectedNum !== null && actualNum !== null ? Math.max(0, expectedNum - actualNum) : null;

  const metricLine =
    input.distance && Number(input.distance) > 0
      ? `${input.distance} km ${input.gigType || "delivery"}`
      : input.hoursWorked && Number(input.hoursWorked) > 0
        ? `${input.hoursWorked} hr ${input.gigType || "gig"}`
        : input.type;

  const payLine =
    actualNum !== null && expectedNum !== null
      ? `₹${actualNum} vs ₹${expectedNum}${diff ? ` (₹${diff} gap)` : ""}`
      : input.description || input.type;

  return {
    provider: "local-fallback",
    text: buildComplaintFallback(lang, {
      platform: input.platform,
      date,
      metricLine,
      payLine,
      ...(input.notes ? { notes: input.notes } : {}),
      workerName: input.workerName || "Gig Worker",
    }),
  };
}

export async function getFatigueCheckIn(
  hoursWorked: number,
  language = "en",
): Promise<{ text: string; provider: string }> {
  const lang = normalizeLang(language);
  try {
    const data = await apiFetch<{ success: boolean; advice: string; provider?: string }>(
      "/api/fatigue",
      {
        method: "POST",
        body: JSON.stringify({ hoursWorked, language: lang }),
      },
      AI_TIMEOUT_MS,
    );
    if (data.success && data.provider === "groq" && data.advice) {
      return { text: data.advice, provider: "groq" };
    }
  } catch {
    // deterministic fallback below
  }
  return {
    provider: "local-fallback",
    text: buildFatigueFallback(lang, hoursWorked),
  };
}

export async function getSavingsAdvice(
  goal: number,
  current: number,
  weeklyEarnings: number,
  weeklyContribution: number,
  estimatedWeeks: number,
  language = "en",
): Promise<{ text: string; provider: string }> {
  const lang = normalizeLang(language);
  try {
    const data = await apiFetch<{ success: boolean; advice: string; provider?: string }>(
      "/api/savings/advice",
      {
        method: "POST",
        body: JSON.stringify({
          goal,
          current,
          weeklyAvgEarning: weeklyEarnings,
          weeklyContribution,
          estimatedWeeks,
          language: lang,
        }),
      },
      AI_TIMEOUT_MS,
    );
    if (data.success && data.provider === "groq" && data.advice) {
      return { text: data.advice, provider: "groq" };
    }
  } catch {
    // deterministic fallback below
  }
  const remaining = Math.max(0, goal - current);
  const pct = goal > 0 ? Math.min(100, Math.round((current / goal) * 100)) : 0;
  return {
    provider: "local-fallback",
    text: buildSavingsFallback(lang, {
      goal,
      remaining,
      pct,
      weeklyContribution,
      estimatedWeeks,
    }),
  };
}

export async function generateUnsafeAlert(input: {
  location: string;
  details?: string;
  contactName?: string;
  contactPhone?: string;
  language?: string;
}): Promise<{
  alertDraft: string;
  whatsappUrl: string;
  smsUrl: string;
  smsSent?: boolean | undefined;
  provider: string;
}> {
  const lang = normalizeLang(input.language);
  try {
    const data = await apiFetch<{
      success: boolean;
      alertDraft: string;
      whatsappUrl: string;
      smsUrl: string;
      provider?: string;
      smsDispatch?: { sent: boolean };
    }>(
      "/api/unsafe",
      { method: "POST", body: JSON.stringify({ ...input, language: lang }) },
      AI_TIMEOUT_MS,
    );
    if (data.success && data.alertDraft) {
      return {
        alertDraft: data.alertDraft,
        whatsappUrl: data.whatsappUrl,
        smsUrl: data.smsUrl,
        smsSent: data.smsDispatch?.sent,
        provider: data.provider === "groq" ? "groq" : "local-fallback",
      };
    }
  } catch {
    // fallback below
  }

  const name = input.contactName || "there";
  const text = buildUnsafeAlertFallback(lang, {
    contactName: name,
    location: input.location,
    ...(input.details ? { details: input.details } : {}),
  });
  const encoded = encodeURIComponent(text);
  const cleanPhone = String(input.contactPhone || "").replace(/[^\d+]/g, "");
  return {
    alertDraft: text,
    whatsappUrl: `https://wa.me/${cleanPhone.replace(/^\+/, "")}?text=${encoded}`,
    smsUrl: `sms:${cleanPhone}?body=${encoded}`,
    provider: "local-fallback",
  };
}

export async function generateUnsafeReport(input: {
  issue: string;
  location: string;
  description: string;
  workerName?: string;
  language?: string;
}): Promise<string> {
  return buildUnsafeReportFallback(normalizeLang(input.language), {
    issue: input.issue,
    location: input.location,
    description: input.description,
    workerName: input.workerName || "Gig Worker",
    date: toLocalDateKey(),
  });
}
