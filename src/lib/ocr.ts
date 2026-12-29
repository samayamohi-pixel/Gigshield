/**
 * Client-side OCR extraction using Tesseract.js.
 * Parses earnings screenshots from Swiggy, Zomato, Uber, Ola, Rapido, Blinkit, Urban Company, etc.
 */
import { createWorker } from "tesseract.js";

export type OcrParsedJob = {
  rawText: string;
  platform?: string;
  gig_type?: string;
  payment?: number;
  distance?: number;
  hours_worked?: number;
};

export function parseGigScreenshotText(text: string): OcrParsedJob {
  const result: OcrParsedJob = { rawText: text };
  const lower = text.toLowerCase();

  // Platform detection
  if (lower.includes("swiggy")) {
    result.platform = "Swiggy";
    result.gig_type = "Food Delivery";
  } else if (lower.includes("zomato")) {
    result.platform = "Zomato";
    result.gig_type = "Food Delivery";
  } else if (lower.includes("blinkit")) {
    result.platform = "Blinkit";
    result.gig_type = "Parcel Delivery";
  } else if (lower.includes("uber")) {
    result.platform = "Uber";
    result.gig_type = "Cab";
  } else if (lower.includes("ola")) {
    result.platform = "Ola";
    result.gig_type = "Cab";
  } else if (lower.includes("rapido")) {
    result.platform = "Rapido";
    result.gig_type = "Cab";
  } else if (lower.includes("urban")) {
    result.platform = "Urban Company";
    result.gig_type = "Electrician";
  }

  // Payment extraction (₹, Rs., INR patterns)
  const moneyMatches = [
    ...text.matchAll(/(?:₹|rs\.?|inr)\s*(\d{1,5}(?:[.,]\d{1,2})?)/gi),
    ...text.matchAll(/(?:earned|earning|payout|fare|total|amount|paid)[:\s]+(\d{1,5}(?:[.,]\d{1,2})?)/gi),
  ];
  const candidatePayments = moneyMatches
    .map((m) => Number((m[1] ?? "0").replace(",", ".")))
    .filter((n) => n >= 10 && n <= 50000);
  if (candidatePayments.length > 0) {
    result.payment = Math.max(...candidatePayments);
  }

  // Distance extraction (km)
  const distMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:km|kms|kilometer|kilometres)/i);
  if (distMatch) {
    result.distance = Number(distMatch[1]);
  }

  // Time / hours extraction
  const hrMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:hr|hrs|hour|hours)/i);
  const minMatch = text.match(/(\d+)\s*(?:min|mins|minute|minutes)/i);
  if (hrMatch) {
    const hrs = Number(hrMatch[1]);
    const extraMin = minMatch ? Number(minMatch[1]) / 60 : 0;
    result.hours_worked = Math.round((hrs + extraMin) * 10) / 10;
  } else if (minMatch) {
    result.hours_worked = Math.max(0.5, Math.round((Number(minMatch[1]) / 60) * 10) / 10);
  }

  return result;
}

export async function scanEarningsScreenshot(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<OcrParsedJob> {
  const worker = await createWorker("eng", 1, {
    logger: (msg) => {
      if (msg.status === "recognizing text" && typeof msg.progress === "number") {
        onProgress?.(Math.round(msg.progress * 100));
      }
    },
  });
  try {
    const { data } = await worker.recognize(file);
    return parseGigScreenshotText(data.text || "");
  } finally {
    await worker.terminate();
  }
}
