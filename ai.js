const GROQ_API_KEY = process.env.GROQ_API_KEY;
const URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.3-70b-versatile";

async function callGroq(systemPrompt, userMessage) {
  try {
    const response = await fetch(URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
      }),
    });
    const data = await response.json();
    return data.choices[0].message.content;
  } catch (e) {
    return `Error connecting to Groq API.`;
  }
}

// ---------- PROMPTS ----------

const CHATBOT_PROMPT = `You are GigShield's AI companion for gig workers in India.
Your job: help workers understand whether their payment was fair based on the type of gig, what their rights are, and how to raise a complaint if needed. Be supportive, practical, and use simple language.
There are exactly two gig categories, each with its own fairness formula:
1. Distance-Based Jobs — Cab, Food Delivery, Parcel Delivery
   Expected Payment = Base Fare (₹40) + (Distance × Rate per km)
   Rates: Cab ₹8/km, Food Delivery ₹7/km, Parcel Delivery ₹7/km
2. Time-Based Jobs — House Help, Electrician, Plumber, Freelancer
   Expected Payment = Hours Worked × Hourly Rate
   Rates: House Help ₹250/hr, Electrician ₹450/hr, Plumber ₹500/hr, Freelancer ₹600/hr
When a worker asks if a payment was fair, first identify the gig_type, use the matching formula to work out expected payment, then compare to what they actually got paid. If a community average is mentioned, factor that in too.
Keep answers short (2-4 sentences unless asked for detail). Be warm but factual. Always use ₹ (rupees), never $.`;

const COMPLAINT_PROMPT = `You are drafting a formal but simple complaint message on behalf of a gig worker who was underpaid.
You will receive: platform, date, gig_type, actual payment, expected payment, and either distance (for Cab/Food Delivery/Parcel Delivery) OR hours worked (for House Help/Electrician/Plumber/Freelancer).
Reference only the one that applies to this gig_type. Write a short, polite, copy-paste-ready complaint message addressed to the platform's support team. Include the job details, the payment discrepancy, and a clear ask for review/correction. End with one line suggesting escalation if no response in 48 hours.
Keep it under 100 words. No preamble, just the message. Always use ₹, never $.`;

const WEEKLY_INSIGHTS_PROMPT = `You are analyzing a week of gig worker job data. Generate 2-3 short, specific insights about earnings patterns — which platform/gig paid better, whether underpayment clustered on certain days, overall trend. Be concrete, use the actual numbers given. Keep it under 60 words total. Always use ₹, never $.`;

const FATIGUE_PROMPT = `You are a caring assistant checking in on a gig worker who has been working long hours. Write a short, gentle check-in message (1-2 sentences) encouraging a break, without being preachy or alarming.`;

const SAVINGS_PROMPT = `You are a financial coach helping a gig worker track progress toward a savings goal. Write a short, encouraging message (1-2 sentences): state progress so far as a rough %, and if weekly earning is given, estimate weeks to reach the goal, plus one small actionable tip. Always use ₹, never $.`;

const UNSAFE_PROMPT = `You are drafting an urgent but calm location-sharing alert for a gig worker who tapped "I feel unsafe." Write a short message (2-3 sentences) to a trusted contact: state the worker feels unsafe, share their location, ask them to check in. Keep it clear, not panic-inducing.`;

// ---------- 1. CHATBOT ----------
let conversation = [{ role: "system", content: CHATBOT_PROMPT }];

export async function chatbot(userQuestion) {
  try {
    conversation.push({ role: "user", content: userQuestion });
    const response = await fetch(URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({ model: MODEL, messages: conversation }),
    });
    const data = await response.json();
    const reply = data.choices[0].message.content;
    conversation.push({ role: "assistant", content: reply });
    return reply;
  } catch (e) {
    return `Error processing chatbot response.`;
  }
}

// ---------- 2. WEEKLY INSIGHTS ----------
export async function weeklyInsights(jobs) {
  return callGroq(WEEKLY_INSIGHTS_PROMPT, `Here is this week's job data: ${JSON.stringify(jobs)}`);
}

// ---------- 3. COMPLAINT GENERATOR ----------
export async function complaintGenerator(platform, date, gigType, actualFare, expectedFare, distance = null, hoursWorked = null) {
  let userMessage = `Platform: ${platform}\nDate: ${date}\nGig type: ${gigType}\n`;
  if (distance !== null) userMessage += `Distance: ${distance} km\n`;
  else if (hoursWorked !== null) userMessage += `Hours worked: ${hoursWorked}\n`;
  userMessage += `Actual payment: ₹${actualFare}\nExpected payment: ₹${expectedFare}`;
  return callGroq(COMPLAINT_PROMPT, userMessage);
}

// ---------- 4. FATIGUE ADVICE ----------
export async function fatigueAdvice(hoursWorked) {
  return callGroq(FATIGUE_PROMPT, `Hours worked today: ${hoursWorked}`);
}

// ---------- 5. SAVINGS ADVICE ----------
export async function savingsAdvice(goal, current, weeklyAvgEarning = null) {
  let userMessage = `Goal: ₹${goal}\nCurrent savings: ₹${current}`;
  if (weeklyAvgEarning) userMessage += `\nWeekly average earning: ₹${weeklyAvgEarning}`;
  return callGroq(SAVINGS_PROMPT, userMessage);
}

// ---------- 6. UNSAFE ALERT DRAFT ----------
export async function unsafeAlert(location) {
  return callGroq(UNSAFE_PROMPT, `Current location: ${location}`);
}