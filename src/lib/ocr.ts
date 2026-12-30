/**
 * Client-side OCR extraction using Tesseract.js (runs 100% locally in the browser).
 * Uses dynamic import so SSR routes never load the Node/CommonJS Tesseract worker.
 * Parses earnings screenshots from Swiggy, Zomato, Uber, Ola, Rapido, Blinkit, Urban Company, etc.
 */

export type OcrParsedJob = {
  rawText: string;
  platform?: string;
  gig_type?: string;
  payment?: number;
  distance?: number;
  hours_worked?: number;
};

export type OcrErrorCode =
  | "invalid_type"
  | "empty_file"
  | "too_large"
  | "corrupt_image"
  | "ocr_failed";

export class OcrValidationError extends Error {
  code: OcrErrorCode;
  constructor(code: OcrErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = "OcrValidationError";
  }
}

export const ALLOWED_OCR_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const MAX_OCR_FILE_BYTES = 10 * 1024 * 1024;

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
    ...text.matchAll(
      /(?:earned|earning|payout|fare|total|amount|paid)[:\s]+(\d{1,5}(?:[.,]\d{1,2})?)/gi,
    ),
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

async function assertReadableImage(file: File): Promise<void> {
  if (typeof window === "undefined" || typeof Image === "undefined") return;
  const objectUrl = URL.createObjectURL(file);
  try {
    await new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) resolve();
        else reject(new OcrValidationError("corrupt_image", "Image has zero dimensions."));
      };
      img.onerror = () =>
        reject(new OcrValidationError("corrupt_image", "Image file appears corrupt or unreadable."));
      img.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function validateOcrFile(file: File): void {
  if (!(ALLOWED_OCR_MIME_TYPES as readonly string[]).includes(file.type)) {
    throw new OcrValidationError(
      "invalid_type",
      "Unsupported file type. Please upload a PNG, JPG, or WebP screenshot.",
    );
  }
  if (file.size === 0) {
    throw new OcrValidationError("empty_file", "The selected image file is empty.");
  }
  if (file.size > MAX_OCR_FILE_BYTES) {
    throw new OcrValidationError(
      "too_large",
      "File is larger than 10 MB. Please upload a smaller screenshot.",
    );
  }
}

export async function scanEarningsScreenshot(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<OcrParsedJob> {
  validateOcrFile(file);
  await assertReadableImage(file);

  try {
    const { createWorker } = await import("tesseract.js");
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
  } catch (err) {
    if (err instanceof OcrValidationError) throw err;
    throw new OcrValidationError(
      "ocr_failed",
      "Could not process screenshot with OCR in this browser.",
    );
  }
}
