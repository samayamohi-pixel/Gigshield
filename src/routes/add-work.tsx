import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Loader2, ScanLine, ShieldCheck, Upload } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { SectionCard } from "@/components/common/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  formatINR,
  platforms,
  safetyAreas,
  TIME_OF_DAY_OPTIONS,
  workCategories,
  type TimeOfDay,
} from "@/lib/mock-data";
import {
  addJob,
  evaluateFairnessLocal,
  evaluateSafetyLocal,
  isDistanceBasedGig,
} from "@/lib/api";
import { scanEarningsScreenshot } from "@/lib/ocr";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/add-work")({
  head: () => ({
    meta: [
      { title: "Add Work — GigShield" },
      {
        name: "description",
        content: "Log a gig manually or scan a screenshot with OCR to auto-check fair wages.",
      },
    ],
  }),
  component: AddWorkPage,
});

function AddWorkPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [saving, setSaving] = useState(false);

  // Controlled state so OCR and live fairness/safety preview stay synced
  const [gigType, setGigType] = useState<string>("Food Delivery");
  const [platform, setPlatform] = useState<string>("Swiggy");
  const [role, setRole] = useState<string>("Food delivery");
  const [hours, setHours] = useState<string>("4");
  const [amount, setAmount] = useState<string>("");
  const [distance, setDistance] = useState<string>("12");
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("Evening");
  const [location, setLocation] = useState<string>("Indiranagar");
  const [notes, setNotes] = useState<string>("");

  // OCR state
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [ocrText, setOcrText] = useState<string>("");
  const [previewUrl, setPreviewUrl] = useState<string>("");

  const fairnessPreview = useMemo(() => {
    const pay = Number(amount) || 0;
    const dist = Number(distance) || 0;
    const hrs = Number(hours) || 0;
    if (pay <= 0) return null;
    return evaluateFairnessLocal({ gig_type: gigType, distance: dist, hours_worked: hrs, payment: pay });
  }, [gigType, amount, distance, hours]);

  const safetyPreview = useMemo(() => {
    if (!location.trim()) return null;
    return evaluateSafetyLocal(location, timeOfDay);
  }, [location, timeOfDay]);

  const [ocrError, setOcrError] = useState<string>("");
  const [ocrSummary, setOcrSummary] = useState<string>("");

  const handleScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrError("");
    setOcrSummary("");

    const allowed = ["image/png", "image/jpeg", "image/webp"];
    if (!allowed.includes(file.type)) {
      setOcrError("Unsupported file type. Please upload a PNG, JPG, or WebP screenshot.");
      e.target.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setOcrError("File is larger than 10 MB. Please upload a smaller screenshot.");
      e.target.value = "";
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setScanning(true);
    setScanProgress(0);
    setOcrText("");
    try {
      const parsed = await scanEarningsScreenshot(file, setScanProgress);
      setOcrText(parsed.rawText.trim());
      const found: string[] = [];
      if (parsed.platform) {
        setPlatform(parsed.platform);
        found.push(`Platform (${parsed.platform})`);
      }
      if (parsed.gig_type) {
        setGigType(parsed.gig_type);
        found.push(`Gig type (${parsed.gig_type})`);
      }
      if (parsed.payment !== undefined) {
        setAmount(String(parsed.payment));
        found.push(`Fare (₹${parsed.payment})`);
      }
      if (parsed.distance !== undefined) {
        setDistance(String(parsed.distance));
        found.push(`Distance (${parsed.distance} km)`);
      }
      if (parsed.hours_worked !== undefined) {
        setHours(String(parsed.hours_worked));
        found.push(`Hours (${parsed.hours_worked})`);
      }
      if (found.length === 0) {
        setOcrError("No fare, distance, or platform values detected. Please review and enter them manually below.");
      } else {
        setOcrSummary(`Auto-filled: ${found.join(", ")}. Please review before saving.`);
        toast.success("Screenshot scanned — verify the auto-filled values below.");
      }
    } catch {
      setOcrError("Could not process screenshot with OCR in this browser. Please enter details manually.");
      toast.error("Could not read screenshot. Enter details manually.");
    } finally {
      setScanning(false);
      e.target.value = "";
    }
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payVal = Number(amount);
    const distVal = Number(distance);
    const hrsVal = Number(hours);
    if (isNaN(payVal) || payVal < 0) {
      toast.error("Please enter a valid payout amount (₹0 or more).");
      return;
    }
    if (isNaN(hrsVal) || hrsVal <= 0 || hrsVal > 24) {
      toast.error("Please enter hours worked between 0.5 and 24.");
      return;
    }
    if (isDistanceBasedGig(gigType) && (isNaN(distVal) || distVal <= 0)) {
      toast.error("Distance-based gigs require distance greater than 0 km.");
      return;
    }
    setSaving(true);
    try {
      const result = await addJob({
        gig_type: gigType,
        platform,
        role: role || gigType,
        hours_worked: Number(hours) || 0,
        payment: Number(amount) || 0,
        distance: Number(distance) || 0,
        date,
        time_of_day: timeOfDay,
        location,
        notes,
      });

      if (result.fairness.status === "Possible Underpayment") {
        toast.warning(
          `Saved — flagged as Possible Underpayment (Expected ${formatINR(result.fairness.expectedPayment)}).`,
        );
      } else {
        toast.success("Work saved! Payout looks fair.");
      }

      if (result.dailyFatigue.isFatigued) {
        toast.warning(result.dailyFatigue.message ?? "Long shift detected — please take a break.");
      }

      navigate({ to: "/history" });
    } catch {
      toast.error("Could not save job. Please check your inputs.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title={t("add.title")}
      subtitle={t("add.subtitle")}
    >
      <div className="space-y-6">
        {/* OCR Screenshot Scanner */}
        <SectionCard
          title={t("add.scanTitle")}
          description="Upload a Swiggy, Zomato, Uber, Rapido, or Blinkit earnings screenshot to auto-fill fare, distance, and time."
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/35 bg-primary-soft/50 px-5 py-4 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft sm:flex-1">
              {scanning ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Scanning screenshot ({scanProgress}%)...
                </>
              ) : (
                <>
                  <Upload className="size-4" /> Upload Earnings Screenshot
                </>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleScreenshot}
                disabled={scanning}
                className="hidden"
              />
            </label>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <ScanLine className="size-4 text-primary" />
              Runs privately in your browser (Tesseract OCR)
            </div>
          </div>
          {ocrError ? (
            <p className="mt-3 rounded-xl border border-warning/30 bg-warning-soft px-3.5 py-2.5 text-xs font-medium text-warning">
              {ocrError}
            </p>
          ) : null}
          {ocrSummary ? (
            <p className="mt-3 rounded-xl border border-success/30 bg-success-soft px-3.5 py-2.5 text-xs font-medium text-success">
              {ocrSummary}
            </p>
          ) : null}
          {previewUrl ? (
            <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-border bg-secondary p-3 sm:flex-row sm:items-start">
              <img
                src={previewUrl}
                alt="Uploaded earnings screenshot preview"
                className="max-h-48 w-auto rounded-xl border border-border object-contain bg-card"
              />
              <div className="flex flex-1 flex-col gap-2">
                <p className="text-xs font-semibold">Screenshot preview attached</p>
                <p className="text-xs text-muted-foreground">
                  Double-check the auto-filled fare, distance, and hours below before saving.
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="w-fit rounded-xl bg-card"
                  onClick={() => {
                    URL.revokeObjectURL(previewUrl);
                    setPreviewUrl("");
                    setOcrText("");
                  }}
                >
                  Clear preview
                </Button>
              </div>
            </div>
          ) : null}
          {ocrText ? (
            <details className="mt-3 rounded-xl bg-secondary p-3 text-xs">
              <summary className="cursor-pointer font-medium">View extracted OCR text</summary>
              <pre className="mt-2 max-h-28 overflow-auto whitespace-pre-wrap text-muted-foreground">
                {ocrText}
              </pre>
            </details>
          ) : null}
        </SectionCard>

        {/* Live Fairness + Safety Preview */}
        {fairnessPreview || safetyPreview ? (
          <div className="grid gap-4 md:grid-cols-2">
            {fairnessPreview ? (
              <div
                className={`rounded-3xl border p-4 ${
                  fairnessPreview.status === "Possible Underpayment"
                    ? "border-warning/30 bg-warning-soft"
                    : "border-success/30 bg-success-soft"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    {fairnessPreview.status === "Possible Underpayment" ? (
                      <AlertTriangle className="size-4 text-warning" />
                    ) : (
                      <CheckCircle2 className="size-4 text-success" />
                    )}
                    Live Fairness Check
                  </span>
                  <Badge
                    variant={
                      fairnessPreview.status === "Possible Underpayment"
                        ? "destructive"
                        : "secondary"
                    }
                    className="rounded-full"
                  >
                    {fairnessPreview.status}
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {fairnessPreview.formulaLabel}
                </p>
                <p className="mt-1 text-sm font-semibold">
                  Expected: {formatINR(fairnessPreview.expectedPayment)} · Entered:{" "}
                  {formatINR(Number(amount) || 0)}
                </p>
              </div>
            ) : null}

            {safetyPreview ? (
              <div className="rounded-3xl border border-border bg-card p-4 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <ShieldCheck className="size-4 text-primary" />
                    Route Safety Heuristic
                  </span>
                  <Badge
                    variant={
                      safetyPreview.riskLevel === "High"
                        ? "destructive"
                        : safetyPreview.riskLevel === "Moderate"
                          ? "outline"
                          : "secondary"
                    }
                    className="rounded-full"
                  >
                    {safetyPreview.score}/100 · {safetyPreview.riskLevel} Risk
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {safetyPreview.area} ({safetyPreview.timeOfDay}) — {safetyPreview.summary}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Manual Form */}
        <SectionCard title={t("add.jobDetails")}>
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="gigTypeSelect">{t("add.gigType")}</Label>
                <Select value={gigType} onValueChange={setGigType}>
                  <SelectTrigger id="gigTypeSelect" aria-label={t("add.gigType")} className="h-12 w-full rounded-xl">
                    <SelectValue placeholder="Select gig type" />
                  </SelectTrigger>
                  <SelectContent>
                    {workCategories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c} ({isDistanceBasedGig(c) ? "per km" : "per hour"})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="platformSelect">{t("add.platform")}</Label>
                <Select value={platform} onValueChange={setPlatform}>
                  <SelectTrigger id="platformSelect" aria-label={t("add.platform")} className="h-12 w-full rounded-xl">
                    <SelectValue placeholder="Select platform" />
                  </SelectTrigger>
                  <SelectContent>
                    {platforms.map((p) => (
                      <SelectItem key={p.id} value={p.name}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">{t("add.amount")}</Label>
                <Input
                  id="amount"
                  type="number"
                  min="0"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="420"
                  className="h-12 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="distance">
                  Distance in km {isDistanceBasedGig(gigType) ? "(used for fairness)" : "(optional)"}
                </Label>
                <Input
                  id="distance"
                  type="number"
                  step="0.1"
                  min="0"
                  required={isDistanceBasedGig(gigType)}
                  value={distance}
                  onChange={(e) => setDistance(e.target.value)}
                  placeholder="15"
                  className="h-12 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="hours">
                  Hours Worked {!isDistanceBasedGig(gigType) ? "(used for fairness)" : ""}
                </Label>
                <Input
                  id="hours"
                  type="number"
                  step="0.5"
                  min="0"
                  required
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  placeholder="4"
                  className="h-12 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">{t("add.date")}</Label>
                <Input
                  id="date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-12 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="timeOfDaySelect">{t("add.timeOfDay")}</Label>
                <Select value={timeOfDay} onValueChange={(v) => setTimeOfDay(v as TimeOfDay)}>
                  <SelectTrigger id="timeOfDaySelect" aria-label={t("add.timeOfDay")} className="h-12 w-full rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIME_OF_DAY_OPTIONS.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">{t("add.location")}</Label>
                <Input
                  id="location"
                  list="gigshield-areas"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Koramangala, Whitefield"
                  className="h-12 rounded-xl"
                />
                <datalist id="gigshield-areas">
                  {safetyAreas.map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="role">Role / Description (optional)</Label>
                <Input
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Food delivery, night cab shift, switchboard repair..."
                  className="h-12 rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">{t("add.notes")}</Label>
              <Textarea
                id="notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Missing surge bonus, heavy rain, long wait at restaurant..."
                className="rounded-2xl"
              />
            </div>

            <Button type="submit" disabled={saving} className="h-12 w-full rounded-xl text-base">
              {saving ? "Checking fairness & saving..." : t("add.save")}
            </Button>
          </form>
        </SectionCard>
      </div>
    </AppShell>
  );
}
