import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkFairness } from './logic/fairness.js';
import { normalizeGigType } from './utils/constants.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROMPTS_DIR = path.join(__dirname, 'prompts');

const URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODELS_URL = 'https://api.groq.com/openai/v1/models';
const DEFAULT_MODEL = 'openai/gpt-oss-120b';
let cachedModel = process.env.GROQ_MODEL || DEFAULT_MODEL;

const LANGUAGE_LABELS = {
  en: 'English',
  hi: 'Hindi (Devanagari script only, simple everyday wording)',
  te: 'Telugu (Telugu script only, simple everyday wording)',
  ta: 'Tamil (Tamil script only, simple everyday wording)',
  kn: 'Kannada (Kannada script only, simple everyday wording)',
};

export function isGroqConfigured() {
  const key = process.env.GROQ_API_KEY;
  return Boolean(key && key.trim().length > 10 && !key.includes('your_groq_api_key'));
}

const FALLBACK_PROMPTS = {
  chatbot:
    "You are GigShield's AI companion for gig workers in India. Keep answers short, warm, factual, and always use ₹ (rupees).",
  complaint:
    'Draft a polite, formal copy-paste-ready complaint message under 100 words addressed to platform support, ending with a 48-hour escalation line. Always use ₹.',
  weeklyInsights:
    'Analyze a week of gig jobs and return 2-3 short, concrete insights under 60 words using ₹.',
  fatigue:
    'Write a gentle, caring 1-2 sentence check-in message encouraging a worker who logged long hours to take a break.',
  savings:
    'Write a short encouraging 1-2 sentence savings update with approximate %, estimated weeks, and one tip using ₹.',
  unsafe:
    'Draft a calm, clear 2-3 sentence location-sharing safety alert to a trusted contact.',
};

function loadPrompt(name) {
  try {
    return fs.readFileSync(path.join(PROMPTS_DIR, `${name}.txt`), 'utf-8').trim();
  } catch {
    return FALLBACK_PROMPTS[name] || '';
  }
}

function withLanguage(prompt, language = 'en') {
  if (!language || language === 'en') return prompt;
  const label = LANGUAGE_LABELS[language] || language;
  return `${prompt}\n\nIMPORTANT: Respond STRICTLY in ${label}. Do NOT mix words from other Indian languages. Keep numbers, dates, and ₹ currency symbols clear.`;
}

const MODEL_CANDIDATES = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'llama-3.3-70b-versatile',
  'qwen/qwen3-32b',
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'llama-4-scout-17b-16e-instruct',
  'llama-3.1-8b-instant',
];
let cachedModels = [];
let cachedModelsAt = 0;
const rateLimitedUntil = new Map();

async function getCandidateModels(apiKey) {
  const now = Date.now();
  if (cachedModels.length === 0 || now - cachedModelsAt > 10 * 60 * 1000) {
    try {
      const res = await fetch(MODELS_URL, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (res.ok) {
        const data = await res.json();
        const ids = (data?.data || []).map((m) => m.id).filter(Boolean);
        const usable = ids.filter(
          (id) => !/whisper|tts|guard|embed|rerank|orpheus|playai|safeguard/i.test(id)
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
      // fall back to static candidate list
    }
  }
  const base = cachedModels.length > 0 ? cachedModels : MODEL_CANDIDATES;
  const preferred = process.env.GROQ_MODEL
    ? [process.env.GROQ_MODEL, ...base.filter((m) => m !== process.env.GROQ_MODEL)]
    : [DEFAULT_MODEL, ...base.filter((m) => m !== DEFAULT_MODEL)];
  const active = preferred.filter((m) => (rateLimitedUntil.get(m) || 0) <= now);
  return active.length > 0 ? active : preferred;
}

async function callGroqMessages(messages) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!isGroqConfigured()) {
    throw new Error('GROQ_API_KEY is not configured');
  }

  const models = await getCandidateModels(apiKey);
  let lastError = 'No Groq model available';

  for (const modelToUse of models.slice(0, 5)) {
    const response = await fetch(URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelToUse,
        messages,
        temperature: 0.4,
      }),
    });

    if (response.status === 429) {
      const errText = await response.text().catch(() => '');
      const cooldownMs = /requests per day|RPD/i.test(errText) ? 10 * 60 * 1000 : 30 * 1000;
      rateLimitedUntil.set(modelToUse, Date.now() + cooldownMs);
      lastError = `Groq API error (429 on ${modelToUse}): ${errText.slice(0, 200)}`;
      continue;
    }

    if (response.status === 404) {
      const errText = await response.text().catch(() => '');
      lastError = `Groq API error (404 on ${modelToUse}): ${errText.slice(0, 200)}`;
      continue;
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Groq API error (${response.status}): ${errText.slice(0, 200)}`);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      lastError = `Empty Groq response from ${modelToUse}`;
      continue;
    }
    return content.trim();
  }

  throw new Error(lastError);
}

// ---------- 1. CHATBOT (stateless per-request memory) ----------
export async function chatbot(userQuestion, history = [], context = {}, language = 'en') {
  const safeHistory = Array.isArray(history)
    ? history
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .slice(-12)
    : [];

  let systemPrompt = withLanguage(loadPrompt('chatbot'), language);
  if (context && Object.keys(context).length > 0) {
    systemPrompt += `\n\nWorker context: ${JSON.stringify(context)}`;
  }

  if (!isGroqConfigured()) {
    return {
      text: buildFallbackChatReply(userQuestion, context),
      provider: 'fallback',
    };
  }

  const reply = await callGroqMessages([
    { role: 'system', content: systemPrompt },
    ...safeHistory,
    { role: 'user', content: userQuestion },
  ]);
  return { text: reply, provider: 'groq' };
}

function buildFallbackChatReply(question = '', context = {}) {
  const q = question.toLowerCase();
  const kmMatch = q.match(/(\d+(?:\.\d+)?)\s*km/);
  const payMatch = q.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)/i);

  if (q.includes('fair') || q.includes('underpaid') || kmMatch) {
    if (kmMatch && payMatch) {
      const km = Number(kmMatch[1]);
      const paid = Number(payMatch[1]);
      const gigType = q.includes('cab') || q.includes('uber') || q.includes('ola') ? 'Cab' : 'Food Delivery';
      const result = checkFairness({ gig_type: gigType, distance: km, payment: paid });
      return `For a ${km} km ${gigType} trip, the fair-rate formula expects ₹${result.expectedPayment} (₹40 base + per-km rate). Compared to ₹${paid}, that is ${result.status}${result.difference < 0 ? ` (₹${Math.abs(result.difference)} short)` : ''}. Keep a screenshot of the fare breakdown if you plan to raise a complaint.`;
    }
    const avg = context.avgHourlyRate ? `₹${context.avgHourlyRate}/hr` : '₹118/hr';
    return `Based on your logged shifts, your average pay is ${avg}. Distance-based gigs should pay ₹40 + (₹7–₹8 × km), and jobs more than 10% below that are flagged as Possible Underpayment. Share your distance and payout and I can check a specific trip!`;
  }
  if (q.includes('complain') || q.includes('dispute') || q.includes('ticket')) {
    return 'Open the Complaint Generator tab, enter the platform, date, actual vs expected payout, and copy the ready-to-send message. Send it to in-app support first, and if there is no reply in 48 hours, escalate to the state gig worker welfare board or labour helpline with screenshots attached.';
  }
  if (q.includes('right') || q.includes('law') || q.includes('welfare')) {
    return 'In India, gig and platform workers are recognized under the Code on Social Security, 2020 (registration via e-Shram portal), and several states have Gig Worker Welfare Boards. Always keep digital copies of payout statements, trip distances, and support tickets to protect your claims.';
  }
  if (q.includes('save') || q.includes('goal')) {
    return 'A practical habit is setting aside 15–20% of your peak-shift earnings right after payout day. Check the Savings tab to see your exact daily target and timeline based on your weekly average.';
  }
  if (q.includes('safe') || q.includes('night') || q.includes('route')) {
    return 'Use the Unsafe Report page to check your area and shift safety score before heading out at night. If anything feels wrong, tap "I Feel Unsafe" to capture your GPS coordinates and draft a calm check-in alert for your trusted contact.';
  }
  return `I'm running in offline demo mode right now, so here's a quick answer: you can log jobs in Add Work (or scan a screenshot with OCR), check fairness automatically, generate complaints, and test safety alerts. Add your GROQ_API_KEY in .env to enable live Llama 3.3 responses!`;
}

// ---------- 2. WEEKLY INSIGHTS ----------
export async function weeklyInsights(jobs = [], stats = null, language = 'en') {
  if (!isGroqConfigured()) {
    const total = stats?.totalEarnings ?? jobs.reduce((s, j) => s + (Number(j.payment) || 0), 0);
    const underpaid =
      stats?.underpaidJobs ?? jobs.filter((j) => j.status === 'Possible Underpayment').length;
    const platforms = Object.entries(stats?.platformBreakdown || {}).sort((a, b) => b[1] - a[1]);
    const topPlatform = platforms[0] ? `${platforms[0][0]} (₹${platforms[0][1].toLocaleString('en-IN')})` : 'your top app';
    const shortfall = stats?.totalShortfall || 0;
    const nightCount = stats?.nightUnderpaid || 0;
    const wow =
      stats?.weekOverWeekPct != null
        ? ` That's ${stats.weekOverWeekPct >= 0 ? `${stats.weekOverWeekPct}% more` : `${Math.abs(stats.weekOverWeekPct)}% less`} than last week (₹${Math.round(stats.currentWeekEarnings || 0).toLocaleString('en-IN')} vs ₹${Math.round(stats.previousWeekEarnings || 0).toLocaleString('en-IN')}).`
        : '';
    return {
      text: `You earned ₹${Math.round(total).toLocaleString('en-IN')} across ${jobs.length} logged jobs, led by ${topPlatform}.${wow} ${underpaid} job(s) were flagged for possible underpayment${shortfall > 0 ? ` (₹${Math.round(shortfall)} total gap)` : ''}${nightCount > 0 ? `, with ${nightCount} happening during night shifts` : ''}.`,
      provider: 'fallback',
    };
  }

  const prompt = withLanguage(loadPrompt('weeklyInsights'), language);
  const text = await callGroqMessages([
    { role: 'system', content: prompt },
    { role: 'user', content: `Weekly job data: ${JSON.stringify(jobs)}\nSummary stats: ${JSON.stringify(stats || {})}` },
  ]);
  return { text, provider: 'groq' };
}

// ---------- 3. COMPLAINT GENERATOR ----------
export async function complaintGenerator(payload = {}, language = 'en') {
  const {
    platform = 'Platform',
    date = new Date().toISOString().slice(0, 10),
    gigType,
    actualFare,
    expectedFare,
    distance = null,
    hoursWorked = null,
    type = 'Payment Discrepancy',
    description = '',
    notes = '',
    workerName = 'Registered Gig Partner',
  } = payload;

  const normalizedType = normalizeGigType(gigType || type);
  const diff =
    expectedFare != null && actualFare != null
      ? Math.max(0, Number(expectedFare) - Number(actualFare))
      : null;

  if (!isGroqConfigured()) {
    const metricLine =
      distance != null && Number(distance) > 0
        ? `for a ${distance} km ${normalizedType} job`
        : hoursWorked != null && Number(hoursWorked) > 0
          ? `for ${hoursWorked} hour(s) of ${normalizedType} work`
          : `regarding ${type}`;

    const payLine =
      actualFare != null && expectedFare != null
        ? `I received ₹${actualFare} instead of the expected fair rate of ₹${expectedFare}${diff ? ` (a shortfall of ₹${diff})` : ''}.`
        : description || 'Please review this issue and verify my account records.';

    return {
      text: `To ${platform} Support Team,\n\nI am writing about my job on ${date} (${metricLine}). ${payLine}${notes ? ` Details: ${notes}` : ''}\n\nPlease review the trip record and adjust the payment discrepancy at the earliest. If I do not receive a response within 48 hours, I will escalate this complaint to the state Gig Worker Welfare Board with supporting records.\n\nThank you,\n${workerName}`,
      provider: 'fallback',
    };
  }

  let userMessage = `Platform: ${platform}\nDate: ${date}\nGig type: ${normalizedType}\nIssue type: ${type}\n`;
  if (distance !== null && distance !== '' && Number(distance) > 0) {
    userMessage += `Distance: ${distance} km\n`;
  } else if (hoursWorked !== null && hoursWorked !== '' && Number(hoursWorked) > 0) {
    userMessage += `Hours worked: ${hoursWorked}\n`;
  }
  if (actualFare != null && actualFare !== '') userMessage += `Actual payment: ₹${actualFare}\n`;
  if (expectedFare != null && expectedFare !== '') userMessage += `Expected payment: ₹${expectedFare}\n`;
  if (description) userMessage += `Description: ${description}\n`;
  if (notes) userMessage += `Additional notes: ${notes}\n`;
  userMessage += `Worker name: ${workerName}`;

  const text = await callGroqMessages([
    { role: 'system', content: withLanguage(loadPrompt('complaint'), language) },
    { role: 'user', content: userMessage },
  ]);
  return { text, provider: 'groq' };
}

// ---------- 4. FATIGUE ADVICE ----------
export async function fatigueAdvice(hoursWorked, language = 'en') {
  if (!isGroqConfigured()) {
    return {
      text: `You've put in ${hoursWorked} hours today — that's real hard work, and your health matters just as much as your earnings. Please take a 20–30 minute break, drink water, and rest before taking the next job.`,
      provider: 'fallback',
    };
  }
  const text = await callGroqMessages([
    { role: 'system', content: withLanguage(loadPrompt('fatigue'), language) },
    { role: 'user', content: `Hours worked today: ${hoursWorked}` },
  ]);
  return { text, provider: 'groq' };
}

// ---------- 5. SAVINGS ADVICE ----------
export async function savingsAdvice(
  goal,
  current,
  weeklyAvgEarning = null,
  language = 'en',
  customWeeklyContribution = null
) {
  const goalNum = Math.max(0, Number(goal) || 0);
  const currentNum = Math.max(0, Number(current) || 0);
  const remaining = Math.max(0, goalNum - currentNum);
  const pct = goalNum > 0 ? Math.min(100, Math.round((currentNum / goalNum) * 100)) : 0;
  const weeklySave =
    customWeeklyContribution && Number(customWeeklyContribution) > 0
      ? Math.round(Number(customWeeklyContribution))
      : Math.max(250, Math.round((Number(weeklyAvgEarning) || 0) * 0.15));
  const weeksLeft = remaining > 0 && weeklySave > 0 ? Math.ceil(remaining / weeklySave) : 0;

  if (!isGroqConfigured()) {
    return {
      text:
        remaining === 0
          ? `Amazing work — you've hit 100% of your ₹${goalNum.toLocaleString('en-IN')} goal!`
          : `You're ${pct}% of the way to ₹${goalNum.toLocaleString('en-IN')} with ₹${remaining.toLocaleString('en-IN')} left. Setting aside ₹${weeklySave.toLocaleString('en-IN')}/week gets you there in about ${weeksLeft} week(s) — try saving your peak weekend bonus first.`,
      provider: 'fallback',
    };
  }

  let userMessage = `Goal: ₹${goalNum}\nCurrent savings: ₹${currentNum}\nRemaining: ₹${remaining}\nWeekly contribution: ₹${weeklySave}\nEstimated weeks: ${weeksLeft}`;
  if (weeklyAvgEarning) userMessage += `\nLast 7 days earnings: ₹${weeklyAvgEarning}`;
  const text = await callGroqMessages([
    {
      role: 'system',
      content: withLanguage(
        `${loadPrompt('savings')} Use the EXACT weekly contribution (₹${weeklySave}) and EXACT estimated weeks (${weeksLeft}) provided — do not recalculate them.`,
        language
      ),
    },
    { role: 'user', content: userMessage },
  ]);
  return { text, provider: 'groq' };
}

// ---------- 6. UNSAFE ALERT DRAFT ----------
export async function unsafeAlert(location, details = '', contactName = 'friend', language = 'en') {
  if (!isGroqConfigured()) {
    return {
      text: `Hi ${contactName}, I'm feeling unsafe during a work shift right now. My current location is: ${location}.${details ? ` Note: ${details}.` : ''} Please check in with me by phone or message and stay reachable until I confirm I'm safe.`,
      provider: 'fallback',
    };
  }

  let userMessage = `Current location: ${location}\nTrusted contact name: ${contactName}`;
  if (details) userMessage += `\nAdditional context: ${details}`;
  const text = await callGroqMessages([
    { role: 'system', content: withLanguage(loadPrompt('unsafe'), language) },
    { role: 'user', content: userMessage },
  ]);
  return { text, provider: 'groq' };
}

// ---------- 7. MULTILINGUAL TRANSLATION ----------
export async function translateText(text, targetLanguage = 'en') {
  if (!text || targetLanguage === 'en') {
    return { text, provider: 'passthrough' };
  }
  if (!isGroqConfigured()) {
    return { text, provider: 'fallback' };
  }
  const label = LANGUAGE_LABELS[targetLanguage] || targetLanguage;
  const translated = await callGroqMessages([
    {
      role: 'system',
      content: `Translate the user's message naturally into ${label}. Preserve numbers, dates, and ₹ currency symbols. Return only the translated text with no explanation.`,
    },
    { role: 'user', content: String(text) },
  ]);
  return { text: translated, provider: 'groq' };
}
