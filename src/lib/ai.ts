/**
 * GigShield AI layer.
 * Calls the Express backend (/api/chat, /api/insights, /api/complaint, /api/fatigue,
 * /api/savings/advice, /api/unsafe) backed by Groq Llama 3.3 70B.
 * Automatically falls back to deterministic local responses if the backend isn't running.
 */
import { apiFetch, evaluateFairnessLocal } from "./api";
import type { WeeklyStats } from "./api";
import type { GigJob } from "./mock-data";

export type ChatMessage = { role: "user" | "assistant"; content: string };

export const suggestedPrompts = [
  "Was my ₹145 payout for 22 km Swiggy fair?",
  "What are my rights as a gig worker?",
  "How do I raise a complaint?",
  "How can I save more each week?",
  "I feel unsafe on a night shift",
];

export async function askAssistant(
  message: string,
  history: ChatMessage[] = [],
  context: Record<string, unknown> = {},
  language = "en",
): Promise<{ reply: string; provider: string }> {
  try {
    const data = await apiFetch<{ success: boolean; reply: string; provider: string }>(
      "/api/chat",
      {
        method: "POST",
        body: JSON.stringify({ message, history, context, language }),
      },
    );
    if (data.success) return { reply: data.reply, provider: data.provider };
  } catch {
    // local fallback
  }

  const q = message.toLowerCase();
  const kmMatch = q.match(/(\d+(?:\.\d+)?)\s*km/);
  const payMatch = q.match(/₹\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:rs|rupee|payout)/i);

  if (kmMatch && payMatch) {
    const km = Number(kmMatch[1]);
    const paid = Number(payMatch[1] ?? payMatch[2]);
    const gigType = q.includes("cab") || q.includes("uber") || q.includes("ola") ? "Cab" : "Food Delivery";
    const result = evaluateFairnessLocal({ gig_type: gigType, distance: km, hours_worked: 0, payment: paid });
    return {
      provider: "local-demo",
      reply: `For a ${km} km ${gigType} trip, the fair-rate formula expects ₹${result.expectedPayment} (₹40 base + per-km rate). Compared to ₹${paid}, this is marked "${result.status}"${result.difference < 0 ? ` — ₹${Math.abs(result.difference)} below fair rate` : ""}. Keep a screenshot of your fare breakdown if you plan to raise a complaint.`,
    };
  }
  if (q.includes("right") || q.includes("law") || q.includes("welfare")) {
    return {
      provider: "local-demo",
      reply:
        "In India, gig and platform workers are recognized under the Code on Social Security, 2020 (you can register on e-Shram). Always save trip screenshots and payout statements — if underpaid, you can complain in-app and escalate after 48 hours to your state Gig Worker Welfare Board.",
    };
  }
  if (q.includes("complain") || q.includes("dispute")) {
    return {
      provider: "local-demo",
      reply:
        "Head to Complaint Generator to draft a copy-paste message showing your exact shortfall (actual vs expected ₹). Send it to platform support and follow up after 48 hours if unresolved.",
    };
  }
  if (q.includes("save") || q.includes("goal")) {
    return {
      provider: "local-demo",
      reply:
        "Try saving 15–20% of your peak weekend shift earnings first. Open the Savings tab to adjust your target and see your exact estimated days to goal.",
    };
  }
  if (q.includes("unsafe") || q.includes("danger") || q.includes("night")) {
    return {
      provider: "local-demo",
      reply:
        "Open Unsafe Report right away and tap 'I Feel Unsafe'. It grabs your GPS coordinates and prepares a calm WhatsApp/SMS alert for your trusted contact.",
    };
  }
  return {
    provider: "local-demo",
    reply: `I analyzed "${message}". Start the Express backend (npm run server) with your GROQ_API_KEY for live AI responses — meanwhile, you can log jobs, run OCR scans, check fairness, generate complaints, and test safety alerts right here!`,
  };
}

export async function generateWeeklyInsights(
  jobs: GigJob[],
  stats: WeeklyStats,
  language = "en",
): Promise<{ text: string; provider: string }> {
  try {
    const data = await apiFetch<{ success: boolean; insights: string; provider: string }>(
      "/api/insights",
      { method: "POST", body: JSON.stringify({ jobs, language }) },
    );
    if (data.success) return { text: data.insights, provider: data.provider };
  } catch {
    // local fallback
  }

  const topPlatform = Object.entries(stats.platformBreakdown).sort((a, b) => b[1] - a[1])[0];
  const wowText =
    stats.weekOverWeekPct !== null
      ? ` That's ${stats.weekOverWeekPct >= 0 ? `${stats.weekOverWeekPct}% more` : `${Math.abs(stats.weekOverWeekPct)}% less`} than last week (₹${stats.currentWeekEarnings.toLocaleString("en-IN")} vs ₹${stats.previousWeekEarnings.toLocaleString("en-IN")}).`
      : "";
  return {
    provider: "local-demo",
    text: `- **Last 7 days**: Earned ₹${stats.currentWeekEarnings.toLocaleString("en-IN")}${topPlatform ? `, led by ${topPlatform[0]} (₹${topPlatform[1].toLocaleString("en-IN")})` : ""}.${wowText}\n- **Fairness check**: ${stats.underpaidJobs} job(s) flagged for possible underpayment${stats.totalShortfall > 0 ? ` (₹${stats.totalShortfall} gap)` : ""}.\n- **Night-shift risk**: ${stats.nightUnderpaid > 0 ? `${stats.nightUnderpaid} underpayment(s) occurred on night shifts — double-check payout breakdowns.` : "No night-shift underpayments in the last 7 days."}`,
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
}): Promise<string> {
  try {
    const data = await apiFetch<{ success: boolean; message: string }>("/api/complaint", {
      method: "POST",
      body: JSON.stringify(input),
    });
    if (data.success) return data.message;
  } catch {
    // fallback
  }

  const date = input.date || new Date().toISOString().slice(0, 10);
  const diff =
    input.expectedFare && input.actualFare
      ? Math.max(0, Number(input.expectedFare) - Number(input.actualFare))
      : null;

  const metricLine =
    input.distance && Number(input.distance) > 0
      ? `for a ${input.distance} km ${input.gigType || "delivery"} trip`
      : input.hoursWorked && Number(input.hoursWorked) > 0
        ? `for ${input.hoursWorked} hour(s) of ${input.gigType || "gig"} work`
        : `regarding ${input.type}`;

  const payLine =
    input.actualFare && input.expectedFare
      ? `I received ₹${input.actualFare} instead of the expected fair payout of ₹${input.expectedFare}${diff ? ` (a shortfall of ₹${diff})` : ""}.`
      : input.description;

  return `To ${input.platform} Support Team,

I am writing regarding my job on ${date} (${metricLine}). ${payLine}${input.notes ? `\nAdditional details: ${input.notes}` : ""}

Please review the job record and process the fair payment adjustment at the earliest. If there is no response within 48 hours, I will escalate this complaint to the state Gig Worker Welfare Board with supporting records.

Thank you,
${input.workerName || "Ravi Kumar"}`;
}

export async function getFatigueCheckIn(hoursWorked: number, language = "en"): Promise<string> {
  try {
    const data = await apiFetch<{ success: boolean; advice: string }>("/api/fatigue", {
      method: "POST",
      body: JSON.stringify({ hoursWorked, language }),
    });
    if (data.success) return data.advice;
  } catch {
    // fallback
  }
  return `You've logged ${hoursWorked} hours today — that takes real stamina. Take a 20–30 minute break, drink water, and rest before your next trip.`;
}

export async function getSavingsAdvice(
  goal: number,
  current: number,
  weeklyEarnings: number,
  weeklyContribution: number,
  estimatedWeeks: number,
  language = "en",
): Promise<string> {
  try {
    const data = await apiFetch<{ success: boolean; advice: string }>("/api/savings/advice", {
      method: "POST",
      body: JSON.stringify({
        goal,
        current,
        weeklyAvgEarning: weeklyEarnings,
        weeklyContribution,
        estimatedWeeks,
        language,
      }),
    });
    if (data.success) return data.advice;
  } catch {
    // fallback
  }
  const remaining = Math.max(0, goal - current);
  const pct = goal > 0 ? Math.min(100, Math.round((current / goal) * 100)) : 0;
  return remaining === 0
    ? `You hit 100% of your ₹${goal.toLocaleString("en-IN")} goal! Ready to set your next milestone.`
    : `You're ${pct}% of the way to ₹${goal.toLocaleString("en-IN")} with ₹${remaining.toLocaleString("en-IN")} remaining. Saving ₹${weeklyContribution.toLocaleString("en-IN")}/week gets you there in about ${estimatedWeeks} week(s) — set aside peak weekend earnings first.`;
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
}> {
  try {
    const data = await apiFetch<{
      success: boolean;
      alertDraft: string;
      whatsappUrl: string;
      smsUrl: string;
      smsDispatch?: { sent: boolean };
    }>("/api/unsafe", { method: "POST", body: JSON.stringify(input) });
    if (data.success) {
      return {
        alertDraft: data.alertDraft,
        whatsappUrl: data.whatsappUrl,
        smsUrl: data.smsUrl,
        smsSent: data.smsDispatch?.sent,
      };
    }
  } catch {
    // fallback
  }

  const name = input.contactName || "there";
  const text = `Hi ${name}, I'm feeling unsafe during a work shift right now. My current location is: ${input.location}.${input.details ? ` Note: ${input.details}.` : ""} Please check in with me and stay reachable until I confirm I'm safe.`;
  const encoded = encodeURIComponent(text);
  const cleanPhone = String(input.contactPhone || "").replace(/[^\d+]/g, "");
  return {
    alertDraft: text,
    whatsappUrl: `https://wa.me/${cleanPhone.replace(/^\+/, "")}?text=${encoded}`,
    smsUrl: `sms:${cleanPhone}?body=${encoded}`,
  };
}

export async function generateUnsafeReport(input: {
  issue: string;
  location: string;
  description: string;
  workerName?: string;
}): Promise<string> {
  return `INCIDENT REPORT — ${input.issue.toUpperCase()}

Location: ${input.location}
Reported by: ${input.workerName || "Ravi Kumar"} (Gig Worker)
Date: ${new Date().toISOString().slice(0, 10)}

Summary of the incident:
${input.description}

Requested action:
1. Immediate review of the incident by the platform safety team.
2. Protective measures for workers assigned to this area/shift.
3. Written confirmation of the action taken within 48 hours.

This report is confidential and filed to help build a safer working community.`;
}
