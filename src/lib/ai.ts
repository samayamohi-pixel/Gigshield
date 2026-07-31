/**
 * Placeholder AI layer.
 * TODO: Replace these functions with real Groq API calls (server function).
 * The UI only depends on the signatures below, so swapping in a backend
 * requires no UI changes.
 */

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function askAssistant(message: string): Promise<string> {
  // TODO: call Groq chat completion with the user's work context.
  await delay(900);
  return `Here's what I found about "${message}".\n\nBased on your last 7 days, your average pay is ₹118/hour. That is fair for your city, but Swiggy paid you about 18% more than Uber this week. Working 6–9 PM on weekends usually earns you the most.`;
}

export const suggestedPrompts = [
  "Is my pay fair?",
  "Help me save money.",
  "Write a complaint.",
  "Report unsafe work.",
  "Best time to work?",
];

export async function generateComplaint(input: {
  platform: string;
  type: string;
  description: string;
  notes?: string;
}): Promise<string> {
  // TODO: call Groq to draft the complaint letter.
  await delay(1400);
  return `To,
The Grievance Officer
${input.platform}

Subject: ${input.type} — Request for resolution

Respected Sir/Madam,

I am a registered gig worker on the ${input.platform} platform. I would like to bring the following matter to your attention:

${input.description}

${input.notes ? `Additional details: ${input.notes}\n\n` : ""}Despite completing the assigned work as per platform guidelines, this issue remains unresolved. I request you to kindly look into the matter and provide a fair resolution within 7 working days.

I have attached the relevant work records for your reference. I would be grateful for your prompt support.

Thank you,
Ravi Kumar
Registered Partner`;
}

export async function generateUnsafeReport(input: {
  issue: string;
  location: string;
  description: string;
}): Promise<string> {
  // TODO: call Groq to draft the safety report.
  await delay(1400);
  return `INCIDENT REPORT — ${input.issue.toUpperCase()}

Location: ${input.location}
Reported by: Ravi Kumar (Gig Worker)

Summary of the incident:
${input.description}

Category: ${input.issue}
Risk level: Requires review by the platform safety team.

Requested action:
1. Immediate review of the incident by the safety team.
2. Protective measures for workers in this area.
3. Written confirmation of the action taken.

This report is confidential and is filed to help build a safer working community.`;
}

export const aiInsight =
  "Swiggy paid you 18% more than Uber today. Try starting your shift 1 hour earlier tomorrow.";

export const savingsSuggestion =
  "Save ₹300 per day to reach your goal in the next 27 days.";

export const weeklySummaryText =
  "Great week! You earned 12% more than last week and kept your working hours healthy. Your fatigue levels stayed low — keep the same rhythm next week.";