import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import {
  chatbot,
  weeklyInsights,
  complaintGenerator,
  fatigueAdvice,
  savingsAdvice,
  unsafeAlert,
  translateText,
  isGroqConfigured,
} from '../ai.js';
import { checkFairness } from '../logic/fairness.js';
import { compareCommunityBenchmark, computeCommunityBenchmarks } from '../logic/benchmark.js';
import { checkDailyFatigue, checkFatigue } from '../logic/fatigue.js';
import { generateWeeklyStats } from '../logic/insights.js';
import { calculateSavingsProgress } from '../logic/savings.js';
import { calculateRouteSafety, inferTimeOfDay } from '../logic/safety.js';
import { normalizeGigType } from '../utils/constants.js';
import { isSupabaseConfigured, supabase } from '../config/supabase.js';
import { createJob, getJobs, updateJob, deleteJob } from '../services/jobsService.js';
import { getSavings, createSavings, updateSavings } from '../services/savingsService.js';
import { getProfile, updateProfile } from '../services/profilesService.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// ---------- In-memory demo store (used automatically when Supabase isn't configured) ----------
const today = new Date();
const daysAgo = (n) => {
  const d = new Date(today);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

let demoJobs = [
  {
    id: 'demo-1',
    platform: 'Swiggy',
    gig_type: 'Food Delivery',
    role: 'Food delivery',
    payment: 145,
    distance: 22,
    hours_worked: 4,
    date: daysAgo(0),
    time_of_day: 'Night',
    location: 'Electronic City',
    notes: 'Late night rain shift',
  },
  {
    id: 'demo-2',
    platform: 'Rapido',
    gig_type: 'Cab',
    role: 'Bike taxi',
    payment: 420,
    distance: 32,
    hours_worked: 5,
    date: daysAgo(0),
    time_of_day: 'Afternoon',
    location: 'Indiranagar',
    notes: 'Back-to-back office rides',
  },
  {
    id: 'demo-3',
    platform: 'Uber',
    gig_type: 'Cab',
    role: 'Auto ride',
    payment: 210,
    distance: 28,
    hours_worked: 4,
    date: daysAgo(1),
    time_of_day: 'Night',
    location: 'Whitefield',
    notes: 'Surge promised but not paid',
  },
  {
    id: 'demo-4',
    platform: 'Zomato',
    gig_type: 'Food Delivery',
    role: 'Food delivery',
    payment: 680,
    distance: 58,
    hours_worked: 6,
    date: daysAgo(2),
    time_of_day: 'Evening',
    location: 'Koramangala',
    notes: 'Dinner rush orders',
  },
  {
    id: 'demo-5',
    platform: 'Blinkit',
    gig_type: 'Parcel Delivery',
    role: 'Grocery delivery',
    payment: 240,
    distance: 20,
    hours_worked: 3,
    date: daysAgo(3),
    time_of_day: 'Morning',
    location: 'Jayanagar',
    notes: 'Quick grocery drops',
  },
  {
    id: 'demo-6',
    platform: 'Urban Company',
    gig_type: 'Electrician',
    role: 'Home wiring repair',
    payment: 1350,
    distance: 4,
    hours_worked: 3,
    date: daysAgo(4),
    time_of_day: 'Afternoon',
    location: 'MG Road',
    notes: 'Switchboard repair job',
  },
  {
    id: 'demo-7',
    platform: 'Swiggy',
    gig_type: 'Food Delivery',
    role: 'Food delivery',
    payment: 810,
    distance: 62,
    hours_worked: 7,
    date: daysAgo(5),
    time_of_day: 'Evening',
    location: 'Koramangala',
    notes: 'Weekend bonus included',
  },
  // Previous week jobs so week-over-week delta computes out of the box
  {
    id: 'demo-prev-1',
    platform: 'Swiggy',
    gig_type: 'Food Delivery',
    role: 'Food delivery',
    payment: 1450,
    distance: 90,
    hours_worked: 7,
    date: daysAgo(8),
    time_of_day: 'Evening',
    location: 'Koramangala',
    notes: 'High demand weekend last week',
  },
  {
    id: 'demo-prev-2',
    platform: 'Uber',
    gig_type: 'Cab',
    role: 'Cab trip',
    payment: 1850,
    distance: 110,
    hours_worked: 8,
    date: daysAgo(10),
    time_of_day: 'Afternoon',
    location: 'Indiranagar',
    notes: 'Airport trips last week',
  },
  {
    id: 'demo-prev-3',
    platform: 'Zomato',
    gig_type: 'Food Delivery',
    role: 'Food delivery',
    payment: 1090,
    distance: 78,
    hours_worked: 6,
    date: daysAgo(12),
    time_of_day: 'Evening',
    location: 'MG Road',
    notes: 'Mid-week dinner orders',
  },
].map((job) => {
  const fairness = checkFairness(job);
  const safety = calculateRouteSafety(job.location, job.time_of_day);
  return {
    ...job,
    expected_payment: fairness.expectedPayment,
    status: fairness.status,
    safety_score: safety.score,
    isSample: true,
    created_at: new Date(job.date).toISOString(),
  };
});

let demoSavings = {
  id: 'demo-savings-1',
  goal_name: 'Buy a New Phone',
  goal_amount: 20000,
  current_saved: 12000,
};

let demoProfile = {
  id: 'demo-user',
  full_name: 'Ravi Kumar',
  email: 'ravi.kumar@example.com',
  phone: '+91 98765 43210',
  city: 'Bengaluru',
  preferred_language: 'en',
  trusted_contact_name: 'Asha Kumar',
  trusted_contact_phone: '+91 98765 00000',
};

// Verifies Supabase JWT when Supabase is configured; never trusts arbitrary caller user IDs
async function resolveUserId(req) {
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (isSupabaseConfigured && supabase && bearer) {
    try {
      const { data, error } = await supabase.auth.getUser(bearer);
      if (!error && data?.user?.id) {
        return data.user.id;
      }
    } catch {
      return null;
    }
  }

  return null;
}

function isTwilioConfigured() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  return Boolean(
    sid &&
      token &&
      from &&
      !sid.includes('your_twilio') &&
      !token.includes('your_twilio')
  );
}

async function sendTwilioSms(toPhone, body) {
  if (!isTwilioConfigured() || !toPhone) return { sent: false, reason: 'not_configured' };
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  const auth = Buffer.from(`${sid}:${token}`).toString('base64');
  const params = new URLSearchParams({ To: toPhone, From: from, Body: body });
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    return { sent: false, reason: `twilio_${res.status}`, detail: errText.slice(0, 120) };
  }
  const data = await res.json();
  return { sent: true, sid: data.sid };
}

async function fetchAllJobs(userId) {
  if (isSupabaseConfigured && userId) {
    return await getJobs(userId);
  }
  return [...demoJobs].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

async function enrichJob(job, allJobs = []) {
  const gigType = normalizeGigType(job.gig_type || job.category, job.role);
  const normalized = { ...job, gig_type: gigType };
  const fairness = checkFairness(normalized);
  const benchmark = await compareCommunityBenchmark(normalized, allJobs);
  const timeOfDay = job.time_of_day || inferTimeOfDay();
  const safety = calculateRouteSafety(job.location || '', timeOfDay);
  return {
    ...normalized,
    time_of_day: timeOfDay,
    expected_payment: fairness.expectedPayment,
    community_average: benchmark.communityAverage,
    safety_score: safety.score,
    status: fairness.status,
    _meta: { fairness, benchmark, safety },
  };
}

// ---------- HEALTH ----------
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    groqConfigured: isGroqConfigured(),
    supabaseConfigured: isSupabaseConfigured,
    twilioConfigured: isTwilioConfigured(),
    storage: isSupabaseConfigured ? 'supabase' : 'in-memory-demo',
  });
});

// ---------- JOBS & ADD WORK ----------
app.get('/api/jobs', async (req, res) => {
  try {
    const userId = await resolveUserId(req);
    const jobs = await fetchAllJobs(userId);
    const enriched = await Promise.all(jobs.map((j) => enrichJob(j, jobs)));
    res.json({ success: true, jobs: enriched, benchmarks: computeCommunityBenchmarks(jobs) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/add-work', async (req, res) => {
  try {
    const userId = await resolveUserId(req);
    const body = req.body || {};
    const gigType = normalizeGigType(body.gig_type || body.category, body.role);
    const payment = Number(body.payment ?? body.amount ?? 0);
    const distance = Number(body.distance ?? 0);
    const hoursWorked = Number(body.hours_worked ?? body.hours ?? 0);
    const date = body.date || new Date().toISOString().slice(0, 10);
    const timeOfDay = body.time_of_day || body.timeOfDay || inferTimeOfDay();
    const location = body.location || body.area || '';

    if (payment < 0 || distance < 0 || hoursWorked < 0) {
      return res.status(400).json({ success: false, error: 'Values cannot be negative' });
    }

    const existing = await fetchAllJobs(userId);
    const rawJob = {
      platform: body.platform || 'Other',
      gig_type: gigType,
      role: body.role || gigType,
      payment,
      distance,
      hours_worked: hoursWorked,
      date,
      time_of_day: timeOfDay,
      location,
      notes: body.notes || '',
    };

    const fairness = checkFairness(rawJob);
    const benchmark = await compareCommunityBenchmark(rawJob, existing);
    const safety = calculateRouteSafety(location, timeOfDay);

    const recordToStore = {
      ...rawJob,
      expected_payment: fairness.expectedPayment,
      community_average: benchmark.communityAverage ?? 0,
      safety_score: safety.score,
      status: fairness.status,
    };

    let saved;
    if (isSupabaseConfigured && userId) {
      saved = await createJob(recordToStore, userId);
    } else {
      saved = {
        id: crypto.randomUUID(),
        ...recordToStore,
        created_at: new Date().toISOString(),
      };
      demoJobs.unshift(saved);
    }

    const updatedJobs = [saved, ...existing];
    const dailyFatigue = checkDailyFatigue(updatedJobs, date);
    const jobFatigue = checkFatigue(saved);

    res.status(201).json({
      success: true,
      job: saved,
      fairness,
      benchmark,
      safety,
      fatigue: dailyFatigue.isFatigued ? dailyFatigue : jobFatigue,
      dailyFatigue,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put('/api/jobs/:id', async (req, res) => {
  try {
    const userId = await resolveUserId(req);
    const { id } = req.params;
    const body = req.body || {};
    const existing = await fetchAllJobs(userId);
    const current = existing.find((j) => j.id === id);
    if (!current) {
      return res.status(404).json({ success: false, error: 'Job not found' });
    }
    const gigType = normalizeGigType(body.gig_type || body.category || current.gig_type, body.role || current.role);
    const merged = {
      ...current,
      platform: body.platform ?? current.platform,
      gig_type: gigType,
      role: body.role ?? current.role,
      payment: Number(body.payment ?? body.amount ?? current.payment),
      distance: Number(body.distance ?? current.distance),
      hours_worked: Number(body.hours_worked ?? body.hours ?? current.hours_worked),
      date: body.date ?? current.date,
      time_of_day: body.time_of_day ?? body.timeOfDay ?? current.time_of_day ?? inferTimeOfDay(),
      location: body.location ?? body.area ?? current.location,
      notes: body.notes ?? current.notes ?? '',
    };

    const fairness = checkFairness(merged);
    const benchmark = await compareCommunityBenchmark(merged, existing.filter((j) => j.id !== id));
    const safety = calculateRouteSafety(merged.location, merged.time_of_day);

    const updates = {
      platform: merged.platform,
      gig_type: merged.gig_type,
      role: merged.role,
      payment: merged.payment,
      distance: merged.distance,
      hours_worked: merged.hours_worked,
      date: merged.date,
      time_of_day: merged.time_of_day,
      location: merged.location,
      notes: merged.notes,
      expected_payment: fairness.expectedPayment,
      community_average: benchmark.communityAverage ?? 0,
      safety_score: safety.score,
      status: fairness.status,
    };

    let saved;
    if (isSupabaseConfigured && userId) {
      saved = await updateJob(id, updates, userId);
    } else {
      const idx = demoJobs.findIndex((j) => j.id === id);
      if (idx === -1) return res.status(404).json({ success: false, error: 'Job not found' });
      demoJobs[idx] = { ...demoJobs[idx], ...updates };
      saved = demoJobs[idx];
    }

    res.json({ success: true, job: saved, fairness, benchmark, safety });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/jobs/:id', async (req, res) => {
  try {
    const userId = await resolveUserId(req);
    const { id } = req.params;
    if (isSupabaseConfigured && userId) {
      await deleteJob(id, userId);
    } else {
      demoJobs = demoJobs.filter((j) => j.id !== id);
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ---------- DASHBOARD & BENCHMARKS ----------
app.get('/api/dashboard', async (req, res) => {
  try {
    const userId = await resolveUserId(req);
    const jobs = await fetchAllJobs(userId);
    const stats = generateWeeklyStats(jobs);
    const benchmarks = computeCommunityBenchmarks(jobs);
    const dailyFatigue = checkDailyFatigue(jobs);
    const savingsRow = isSupabaseConfigured && userId ? await getSavings(userId) : demoSavings;
    const savingsProgress = calculateSavingsProgress(savingsRow, (stats.totalEarnings || 0) / 7);

    res.json({
      success: true,
      stats,
      dailyFatigue,
      savings: savingsRow,
      savingsProgress,
      benchmarks,
      recentJobs: jobs.slice(0, 5),
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/benchmarks', async (req, res) => {
  try {
    const userId = await resolveUserId(req);
    const jobs = await fetchAllJobs(userId);
    res.json({ success: true, benchmarks: computeCommunityBenchmarks(jobs) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ---------- ROUTE SAFETY SCORE ----------
app.post('/api/safety-score', (req, res) => {
  const { area = '', location = '', timeOfDay = null, time_of_day = null } = req.body || {};
  const result = calculateRouteSafety(area || location, timeOfDay || time_of_day);
  res.json({ success: true, safety: result });
});

// ---------- SAVINGS ----------
app.get('/api/savings', async (req, res) => {
  try {
    const userId = await resolveUserId(req);
    const jobs = await fetchAllJobs(userId);
    const stats = generateWeeklyStats(jobs);
    const savingsRow = isSupabaseConfigured && userId ? await getSavings(userId) : demoSavings;
    const progress = calculateSavingsProgress(savingsRow, stats.totalEarnings / 7);
    res.json({ success: true, savings: savingsRow, progress, weeklyAverage: stats.totalEarnings });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/savings', async (req, res) => {
  try {
    const userId = await resolveUserId(req);
    const { goal_name, goal_amount, current_saved } = req.body || {};
    const updates = {
      goal_name: goal_name || demoSavings.goal_name,
      goal_amount: Number(goal_amount ?? demoSavings.goal_amount),
      current_saved: Number(current_saved ?? demoSavings.current_saved),
    };

    let saved;
    if (isSupabaseConfigured && userId) {
      const existing = await getSavings(userId);
      saved = existing
        ? await updateSavings(existing.id, updates, userId)
        : await createSavings(updates, userId);
    } else {
      demoSavings = { ...demoSavings, ...updates };
      saved = demoSavings;
    }

    const jobs = await fetchAllJobs(userId);
    const stats = generateWeeklyStats(jobs);
    const progress = calculateSavingsProgress(saved, stats.totalEarnings / 7);
    res.json({ success: true, savings: saved, progress });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ---------- PROFILE ----------
app.get('/api/profile', async (req, res) => {
  try {
    const userId = await resolveUserId(req);
    const profile = isSupabaseConfigured && userId ? await getProfile(userId) : demoProfile;
    res.json({ success: true, profile: profile || demoProfile });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put('/api/profile', async (req, res) => {
  try {
    const userId = await resolveUserId(req);
    const updates = {
      full_name: req.body?.full_name ?? demoProfile.full_name,
      phone: req.body?.phone ?? demoProfile.phone,
      city: req.body?.city ?? demoProfile.city,
      preferred_language: req.body?.preferred_language ?? demoProfile.preferred_language,
      trusted_contact_name: req.body?.trusted_contact_name ?? demoProfile.trusted_contact_name,
      trusted_contact_phone: req.body?.trusted_contact_phone ?? demoProfile.trusted_contact_phone,
    };
    let saved;
    if (isSupabaseConfigured && userId) {
      saved = await updateProfile(userId, updates);
    } else {
      demoProfile = { ...demoProfile, ...updates };
      saved = demoProfile;
    }
    res.json({ success: true, profile: saved });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ---------- AI ROUTES ----------
app.post('/api/chat', async (req, res) => {
  try {
    const { message, history = [], context = {}, language = 'en' } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, error: 'Message missing' });
    }
    const result = await chatbot(String(message), history, context, language);
    res.json({ success: true, reply: result.text, provider: result.provider });
  } catch (error) {
    res.status(502).json({ success: false, error: error.message });
  }
});

app.post('/api/insights', async (req, res) => {
  try {
    const userId = await resolveUserId(req);
    const language = req.body?.language || 'en';
    const jobs = Array.isArray(req.body?.jobs) ? req.body.jobs : await fetchAllJobs(userId);
    const stats = generateWeeklyStats(jobs);
    const result = await weeklyInsights(jobs, stats, language);
    res.json({ success: true, insights: result.text, stats, provider: result.provider });
  } catch (error) {
    res.status(502).json({ success: false, error: error.message });
  }
});

app.post('/api/complaint', async (req, res) => {
  try {
    const { language = 'en', ...payload } = req.body || {};
    const result = await complaintGenerator(payload, language);
    res.json({ success: true, message: result.text, provider: result.provider });
  } catch (error) {
    res.status(502).json({ success: false, error: error.message });
  }
});

app.post('/api/fatigue', async (req, res) => {
  try {
    const { hoursWorked, language = 'en' } = req.body || {};
    if (hoursWorked === undefined) {
      return res.status(400).json({ success: false, error: 'hoursWorked missing' });
    }
    const result = await fatigueAdvice(hoursWorked, language);
    res.json({ success: true, advice: result.text, provider: result.provider });
  } catch (error) {
    res.status(502).json({ success: false, error: error.message });
  }
});

app.post('/api/savings/advice', async (req, res) => {
  try {
    const { goal, current, weeklyAvgEarning, weeklyContribution, language = 'en' } = req.body || {};
    if (goal === undefined || current === undefined) {
      return res.status(400).json({ success: false, error: 'Required inputs missing' });
    }
    const result = await savingsAdvice(
      goal,
      current,
      weeklyAvgEarning,
      language,
      weeklyContribution
    );
    res.json({ success: true, advice: result.text, provider: result.provider });
  } catch (error) {
    res.status(502).json({ success: false, error: error.message });
  }
});

app.post('/api/unsafe', async (req, res) => {
  try {
    const {
      location,
      details = '',
      contactName = demoProfile.trusted_contact_name,
      contactPhone = demoProfile.trusted_contact_phone,
      language = 'en',
    } = req.body || {};
    if (!location) {
      return res.status(400).json({ success: false, error: 'Location missing' });
    }
    const result = await unsafeAlert(location, details, contactName, language);
    const encodedMsg = encodeURIComponent(result.text);
    const cleanPhone = String(contactPhone || '').replace(/[^\d+]/g, '');
    const smsDispatch = isTwilioConfigured()
      ? await sendTwilioSms(cleanPhone, result.text)
      : { sent: false, reason: 'not_configured' };
    res.json({
      success: true,
      alertDraft: result.text,
      provider: result.provider,
      smsDispatch,
      whatsappUrl: `https://wa.me/${cleanPhone.replace(/^\+/, '')}?text=${encodedMsg}`,
      smsUrl: `sms:${cleanPhone}?body=${encodedMsg}`,
    });
  } catch (error) {
    res.status(502).json({ success: false, error: error.message });
  }
});

// ---------- TRANSLATION ENDPOINT ----------
app.post('/api/translate', async (req, res) => {
  try {
    const { text, targetLanguage = 'en' } = req.body || {};
    if (!text) return res.status(400).json({ success: false, error: 'Text missing' });
    const result = await translateText(text, targetLanguage);
    res.json({ success: true, translatedText: result.text, provider: result.provider });
  } catch (error) {
    res.status(502).json({ success: false, error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`GigShield API running at http://localhost:${PORT}`);
  console.log(
    `Groq AI: ${isGroqConfigured() ? 'connected' : 'fallback demo mode'} | Storage: ${
      isSupabaseConfigured ? 'Supabase' : 'in-memory demo'
    }`
  );
});
