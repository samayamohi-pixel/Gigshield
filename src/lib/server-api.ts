/**
 * Web-standard /api/* handler for serverless production deployments (Vercel / Nitro).
 * Reuses the exact same fairness, safety, and Groq AI logic (openai/gpt-oss-120b + auto-fallback).
 */
import {
  BASE_FARE,
  DISTANCE_RATES,
  HOURLY_RATES,
  SEED_BENCHMARKS,
  evaluateFairnessLocal,
  evaluateSafetyLocal,
} from "./api";
import type { TimeOfDay } from "./mock-data";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODELS_URL = "https://api.groq.com/openai/v1/models";
const DEFAULT_MODEL = "openai/gpt-oss-120b";
const MODEL_CANDIDATES = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "llama-3.3-70b-versatile",
  "qwen/qwen3-32b",
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "llama-4-scout-17b-16e-instruct",
  "llama-3.1-8b-instant",
];
let cachedModels: string[] = [];
let cachedModelsAt = 0;
const rateLimitedUntil = new Map<string, number>();

const LANGUAGE_LABELS: Record<string, string> = {
  en: "English",
  hi: "Hindi (Devanagari script only, simple everyday wording)",
  te: "Telugu (Telugu script only, simple everyday wording)",
  ta: "Tamil (Tamil script only, simple everyday wording)",
  kn: "Kannada (Kannada script only, simple everyday wording)",
};

const PROMPTS = {
  chatbot: `You are GigShield's AI companion for gig workers in India.
Help workers understand whether their payment was fair, what their rights are, and how to raise a complaint.
Distance-Based Jobs (Cab ₹8/km, Food Delivery ₹7/km, Parcel Delivery ₹7/km): Expected = ₹40 + (Distance × Rate/km).
Time-Based Jobs (House Help ₹250/hr, Electrician ₹450/hr, Plumber ₹500/hr, Freelancer ₹600/hr): Expected = Hours × Hourly Rate.
Keep answers short (2-4 sentences unless asked for detail), warm, factual, and always use ₹ (never $).`,
  complaint: `Draft a formal but simple copy-paste-ready complaint message under 100 words addressed to platform support on behalf of an underpaid gig worker. Include job details, actual vs expected ₹ payout, ask for review, and end with one line about escalating to the state Gig Worker Welfare Board after 48 hours. No preamble. Always use ₹.`,
  weeklyInsights: `Analyze a week of gig worker job data. Return exactly 3 short bullet points, ONE PER LINE, each starting with "- **Short Title**: ". Cover: earnings/best platform, underpayment patterns (exact ₹ amounts), and a safety/shift tip. Under 65 words total. Always use ₹. No extra intro or outro.`,
  fatigue: `Write a gentle, caring 1-2 sentence check-in message encouraging a gig worker who worked long hours to take a break. Be warm, not preachy.`,
  savings: `Write a short encouraging 1-2 sentence savings update: state rough %, estimate weeks to goal if weekly earning is given, and give one practical tip using ₹.`,
  unsafe: `Draft a calm, clear 2-3 sentence location-sharing safety alert to a trusted contact stating the worker feels unsafe, sharing their location, and asking them to check in.`,
};

function isGroqReady(): boolean {
  const key = process.env["GROQ_API_KEY"];
  return Boolean(key && key.trim().length > 10 && !key.includes("your_groq_api_key"));
}

function withLang(prompt: string, language = "en") {
  if (!language || language === "en") return prompt;
  return `${prompt}\n\nIMPORTANT: Respond STRICTLY in ${LANGUAGE_LABELS[language] ?? language}. Do NOT mix words from other Indian languages. Keep numbers, dates, and ₹ symbols clear.`;
}

async function getCandidateModels(apiKey: string): Promise<string[]> {
  const envModel = process.env["GROQ_MODEL"];
  const now = Date.now();
  if (cachedModels.length === 0 || now - cachedModelsAt > 10 * 60 * 1000) {
    try {
      const res = await fetch(GROQ_MODELS_URL, { headers: { Authorization: `Bearer ${apiKey}` } });
      if (res.ok) {
        const data = (await res.json()) as { data?: { id?: string }[] };
        const ids = (data.data ?? []).map((m) => m.id ?? "").filter(Boolean);
        const usable = ids.filter(
          (id) => !/whisper|tts|guard|embed|rerank|orpheus|playai|safeguard/i.test(id),
        );
        const ordered = [
          ...MODEL_CANDIDATES.filter((m) => usable.includes(m)),
          ...usable.filter((m) => !MODEL_CANDIDATES.includes(m)),
        ];
        if (ordered.length > 0) {
          cachedModels = ordered;
          cachedModelsAt = now;
        }
      }
    } catch {
      // fall back to static list
    }
  }
  const base = cachedModels.length > 0 ? cachedModels : MODEL_CANDIDATES;
  const preferred = envModel ? [envModel, ...base.filter((m) => m !== envModel)] : [DEFAULT_MODEL, ...base.filter((m) => m !== DEFAULT_MODEL)];
  const active = preferred.filter((m) => (rateLimitedUntil.get(m) ?? 0) <= now);
  return active.length > 0 ? active : preferred;
}

class GroqRateLimitError extends Error {
  constructor(msg: string) {
    super(msg);
    this.name = "GroqRateLimitError";
  }
}

async function callGroq(messages: { role: string; content: string }[]): Promise<string> {
  const apiKey = process.env["GROQ_API_KEY"] ?? "";
  const models = await getCandidateModels(apiKey);
  let sawRateLimit = false;
  let lastError = "No Groq model available";

  for (const model of models.slice(0, 5)) {
    const res = await fetch(GROQ_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages, temperature: 0.4 }),
    });

    if (res.status === 429) {
      sawRateLimit = true;
      const errText = await res.text().catch(() => "");
      // Cool down rate-limited model (10 min for daily quota, 30s for per-minute)
      const cooldownMs = /requests per day|RPD/i.test(errText) ? 10 * 60 * 1000 : 30 * 1000;
      rateLimitedUntil.set(model, Date.now() + cooldownMs);
      lastError = `Groq API error (429 on ${model}): ${errText.slice(0, 200)}`;
      continue;
    }
    if (res.status === 404) {
      const errText = await res.text().catch(() => "");
      lastError = `Groq API error (404 on ${model}): ${errText.slice(0, 200)}`;
      continue;
    }
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Groq API error (${res.status}): ${errText.slice(0, 200)}`);
    }
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      lastError = `Empty Groq response from ${model}`;
      continue;
    }
    return content.trim();
  }

  if (sawRateLimit) throw new GroqRateLimitError(lastError);
  throw new Error(lastError);
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type,Authorization",
    },
  });
}

async function readBody(req: Request): Promise<Record<string, unknown>> {
  try {
    return (await req.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function handleServerApiRequest(request: Request): Promise<Response> {
  if (request.method === "OPTIONS") return json({ ok: true }, 204);
  const url = new URL(request.url);
  const path = url.pathname;

  try {
    if (path === "/api/health") {
      return json({
        ok: true,
        groqConfigured: isGroqReady(),
        supabaseConfigured: Boolean(process.env["SUPABASE_URL"] && process.env["SUPABASE_ANON_KEY"]),
        twilioConfigured: Boolean(
          process.env["TWILIO_ACCOUNT_SID"] &&
            process.env["TWILIO_AUTH_TOKEN"] &&
            process.env["TWILIO_FROM_NUMBER"],
        ),
        storage: "serverless-client-hybrid",
      });
    }

    if (path === "/api/chat" && request.method === "POST") {
      const body = await readBody(request);
      const message = String(body["message"] ?? "").trim();
      const language = String(body["language"] ?? "en");
      const history = Array.isArray(body["history"])
        ? (body["history"] as { role: string; content: string }[])
            .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
            .slice(-12)
        : [];
      const context = body["context"] as Record<string, unknown> | undefined;
      if (!message) return json({ success: false, error: "Message missing" }, 400);

      if (!isGroqReady()) {
        return json({ success: false, error: "GROQ_API_KEY missing" }, 503);
      }
      let sys = withLang(PROMPTS.chatbot, language);
      if (context && Object.keys(context).length > 0) {
        sys += `\n\nWorker context: ${JSON.stringify(context)}`;
      }
      const reply = await callGroq([{ role: "system", content: sys }, ...history, { role: "user", content: message }]);
      return json({ success: true, reply, provider: "groq" });
    }

    if (path === "/api/insights" && request.method === "POST") {
      const body = await readBody(request);
      const jobs = Array.isArray(body["jobs"]) ? body["jobs"] : [];
      const stats = body["stats"] as Record<string, unknown> | undefined;
      const language = String(body["language"] ?? "en");
      if (!isGroqReady()) {
        return json({ success: false, error: "GROQ_API_KEY missing" }, 503);
      }
      const sys = `${withLang(PROMPTS.weeklyInsights, language)}\n\nQuote ONLY the exact numbers, dates, and top platform from the provided summary stats. Do not invent or recalculate figures.`;
      const insights = await callGroq([
        { role: "system", content: sys },
        {
          role: "user",
          content: `Summary stats: ${JSON.stringify(stats ?? {})}\nSelected-period jobs: ${JSON.stringify(jobs)}`,
        },
      ]);
      return json({ success: true, insights, provider: "groq" });
    }

    if (path === "/api/complaint" && request.method === "POST") {
      const body = await readBody(request);
      const language = String(body["language"] ?? "en");
      if (!isGroqReady()) return json({ success: false, error: "GROQ_API_KEY missing" }, 503);
      const message = await callGroq([
        { role: "system", content: withLang(PROMPTS.complaint, language) },
        { role: "user", content: JSON.stringify(body) },
      ]);
      return json({ success: true, message, provider: "groq" });
    }

    if (path === "/api/fatigue" && request.method === "POST") {
      const body = await readBody(request);
      const hoursWorked = body["hoursWorked"];
      const language = String(body["language"] ?? "en");
      if (hoursWorked === undefined) return json({ success: false, error: "hoursWorked missing" }, 400);
      if (!isGroqReady()) return json({ success: false, error: "GROQ_API_KEY missing" }, 503);
      const advice = await callGroq([
        { role: "system", content: withLang(PROMPTS.fatigue, language) },
        { role: "user", content: `Hours worked today: ${String(hoursWorked)}` },
      ]);
      return json({ success: true, advice, provider: "groq" });
    }

    if (path === "/api/savings/advice" && request.method === "POST") {
      const body = await readBody(request);
      const goal = Number(body["goal"]);
      const current = Number(body["current"]);
      const weeklyAvgEarning = Number(body["weeklyAvgEarning"] ?? 0);
      const weeklyContribution = Number(body["weeklyContribution"] ?? Math.max(250, Math.round(weeklyAvgEarning * 0.15)));
      const remaining = Math.max(0, goal - current);
      const estimatedWeeks = Number(
        body["estimatedWeeks"] ?? (remaining > 0 && weeklyContribution > 0 ? Math.ceil(remaining / weeklyContribution) : 0),
      );
      const language = String(body["language"] ?? "en");
      if (isNaN(goal) || isNaN(current)) {
        return json({ success: false, error: "Required inputs missing" }, 400);
      }
      if (!isGroqReady()) return json({ success: false, error: "GROQ_API_KEY missing" }, 503);
      const advice = await callGroq([
        {
          role: "system",
          content: withLang(
            `${PROMPTS.savings} Use the EXACT weekly contribution (₹${weeklyContribution}) and EXACT estimated weeks (${estimatedWeeks}) supplied — do not recalculate them.`,
            language,
          ),
        },
        {
          role: "user",
          content: `Goal: ₹${goal}\nCurrent savings: ₹${current}\nRemaining: ₹${remaining}\nLast 7 days earnings: ₹${weeklyAvgEarning}\nWeekly contribution: ₹${weeklyContribution}\nEstimated weeks: ${estimatedWeeks}`,
        },
      ]);
      return json({ success: true, advice, provider: "groq" });
    }

    if (path === "/api/unsafe" && request.method === "POST") {
      const body = await readBody(request);
      const location = String(body["location"] ?? "").trim();
      const details = String(body["details"] ?? "");
      const contactName = String(body["contactName"] ?? "friend");
      const contactPhone = String(body["contactPhone"] ?? "");
      const language = String(body["language"] ?? "en");
      if (!location) return json({ success: false, error: "Location missing" }, 400);

      const alertDraft = isGroqReady()
        ? await callGroq([
            { role: "system", content: withLang(PROMPTS.unsafe, language) },
            { role: "user", content: `Current location: ${location}\nTrusted contact: ${contactName}\nContext: ${details}` },
          ])
        : `Hi ${contactName}, I'm feeling unsafe during a work shift right now. My current location is: ${location}.${details ? ` Note: ${details}.` : ""} Please check in with me until I confirm I'm safe.`;

      const cleanPhone = contactPhone.replace(/[^\d+]/g, "");
      const encoded = encodeURIComponent(alertDraft);
      return json({
        success: true,
        alertDraft,
        provider: isGroqReady() ? "groq" : "fallback",
        smsDispatch: { sent: false, reason: "link_mode" },
        whatsappUrl: `https://wa.me/${cleanPhone.replace(/^\+/, "")}?text=${encoded}`,
        smsUrl: `sms:${cleanPhone}?body=${encoded}`,
      });
    }

    if (path === "/api/safety-score" && request.method === "POST") {
      const body = await readBody(request);
      const area = String(body["area"] ?? body["location"] ?? "");
      const timeOfDay = (String(body["timeOfDay"] ?? body["time_of_day"] ?? "Night") as TimeOfDay);
      return json({ success: true, safety: evaluateSafetyLocal(area, timeOfDay) });
    }

    if (path === "/api/translate" && request.method === "POST") {
      const body = await readBody(request);
      const text = String(body["text"] ?? "");
      const targetLanguage = String(body["targetLanguage"] ?? "en");
      if (!text) return json({ success: false, error: "Text missing" }, 400);
      if (!isGroqReady() || targetLanguage === "en") {
        return json({ success: true, translatedText: text, provider: "passthrough" });
      }
      const translatedText = await callGroq([
        {
          role: "system",
          content: `Translate naturally into ${LANGUAGE_LABELS[targetLanguage] ?? targetLanguage}. Preserve numbers, dates, and ₹ symbols. Return only the translation.`,
        },
        { role: "user", content: text },
      ]);
      return json({ success: true, translatedText, provider: "groq" });
    }

    if (path === "/api/benchmarks" && request.method === "GET") {
      return json({ success: true, benchmarks: SEED_BENCHMARKS });
    }

    if (path === "/api/fairness-check" && request.method === "POST") {
      const body = await readBody(request);
      const gig_type = String(body["gig_type"] ?? "Food Delivery");
      const payment = Number(body["payment"] ?? 0);
      const distance = Number(body["distance"] ?? 0);
      const hours_worked = Number(body["hours_worked"] ?? 0);
      return json({
        success: true,
        baseFare: BASE_FARE,
        rates: { distance: DISTANCE_RATES, hourly: HOURLY_RATES },
        fairness: evaluateFairnessLocal({ gig_type, payment, distance, hours_worked }),
      });
    }

    return json({ success: false, error: "API route not found" }, 404);
  } catch (err) {
    if (err instanceof GroqRateLimitError) {
      return json({ success: false, errorType: "rate_limit", error: err.message }, 429);
    }
    return json({ success: false, error: err instanceof Error ? err.message : "Server error" }, 502);
  }
}
