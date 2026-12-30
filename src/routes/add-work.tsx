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
  fetchJobs,
  isDistanceBasedGig,
  toLocalDateKey,
} from "@/lib/api";
import {
  ALLOWED_OCR_MIME_TYPES,
  OcrValidationError,
  scanEarningsScreenshot,
} from "@/lib/ocr";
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

  // Start blank for new entries to prevent accidental duplicate/example submissions
  const [gigType, setGigType] = useState<string>("");
  const [platform, setPlatform] = useState<string>("");
  const [role, setRole] = useState<string>("");
  const [hours, setHours] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [distance, setDistance] = useState<string>("");
  const [date, setDate] = useState<string>(() => toLocalDateKey());
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay | "">("");
  const [location, setLocation] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [duplicateConfirmed, setDuplicateConfirmed] = useState(false);

  // OCR state
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [ocrText, setOcrText] = useState<string>("");
  const [previewUrl, setPreviewUrl] = useState<string>("");

  const fairnessPreview = useMemo(() => {
    const pay = Number(amount);
    const dist = Number(distance) || 0;
    const hrs = Number(hours) || 0;
    if (!gigType || amount.trim() === "" || Number.isNaN(pay) || pay < 0) return null;
    return evaluateFairnessLocal({ gig_type: gigType, distance: dist, hours_worked: hrs, payment: pay });
  }, [gigType, amount, distance, hours]);

  const safetyPreview = useMemo(() => {
    if (!location.trim() || !timeOfDay) return null;
    return evaluateSafetyLocal(location, timeOfDay);
  }, [location, timeOfDay]);

  const [ocrError, setOcrError] = useState<string>("");
  const [ocrSummary, setOcrSummary] = useState<string>("");

  const handleScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrError("");
    setOcrSummary("");

    const allowed = ALLOWED_OCR_MIME_TYPES as readonly string[];
    if (!allowed.includes(file.type)) {
      setOcrError(t("add.ocrInvalidType"));
      e.target.value = "";
      return;
    }
    if (file.size === 0) {
      setOcrError(t("add.ocrEmptyFile"));
      e.target.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setOcrError(t("add.ocrTooLarge"));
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
        found.push(`${t("add.platform")} (${parsed.platform})`);
      }
      if (parsed.gig_type) {
        setGigType(parsed.gig_type);
        found.push(`${t("add.gigType")} (${parsed.gig_type})`);
      }
      if (parsed.payment !== undefined) {
        setAmount(String(parsed.payment));
        found.push(`₹${parsed.payment}`);
      }
      if (parsed.distance !== undefined) {
        setDistance(String(parsed.distance));
        found.push(`${parsed.distance} km`);
      }
      if (parsed.hours_worked !== undefined) {
        setHours(String(parsed.hours_worked));
        found.push(`${parsed.hours_worked} hr`);
      }
      if (found.length === 0) {
        setOcrError(t("add.ocrNoValues"));
      } else {
        setOcrSummary(t("add.ocrSummary").replace("{fields}", found.join(", ")));
        toast.success(t("add.ocrSummary").replace("{fields}", found.join(", ")));
      }
    } catch (err) {
      if (err instanceof OcrValidationError) {
        if (err.code === "invalid_type") setOcrError(t("add.ocrInvalidType"));
        else if (err.code === "empty_file") setOcrError(t("add.ocrEmptyFile"));
        else if (err.code === "too_large") setOcrError(t("add.ocrTooLarge"));
        else if (err.code === "corrupt_image") setOcrError(t("add.ocrCorrupt"));
        else setOcrError(t("add.ocrFailed"));
      } else {
        setOcrError(t("add.ocrFailed"));
      }
      toast.error(t("add.ocrFailed"));
    } finally {
      setScanning(false);
      e.target.value = "";
    }
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const errs: Record<string, string> = {};
    const payVal = amount.trim() === "" ? NaN : Number(amount);
    const distVal = distance.trim() === "" ? 0 : Number(distance);
    const hrsVal = hours.trim() === "" ? NaN : Number(hours);

    if (!gigType) {
      errs["gigType"] = t("add.valGigType");
    }
    if (!platform) {
      errs["platform"] = t("add.valPlatform");
    }
    if (!timeOfDay) {
      errs["timeOfDay"] = t("add.valShift");
    }
    if (amount.trim() === "") {
      errs["amount"] = t("add.valAmountRequired");
    } else if (Number.isNaN(payVal) || payVal < 0 || payVal > 500000) {
      errs["amount"] = t("add.valAmount");
    }
    if (Number.isNaN(hrsVal) || hrsVal < 0.25 || hrsVal > 24) {
      errs["hours"] = t("add.valHours");
    }
    if (gigType && isDistanceBasedGig(gigType)) {
      if (distance.trim() === "" || Number.isNaN(distVal) || distVal <= 0 || distVal > 2000) {
        errs["distance"] = t("add.valDistance");
      }
    } else if (Number.isNaN(distVal) || distVal < 0 || distVal > 2000) {
      errs["distance"] = t("add.valDistanceOpt");
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      errs["date"] = t("add.valDate");
    }

    setFieldErrors(errs);
    const firstErr = Object.values(errs)[0];
    if (firstErr) {
      toast.error(firstErr);
      return;
    }

    if (!duplicateConfirmed) {
      const { jobs: existing } = await fetchJobs();
      const dup = existing.find(
        (j) =>
          j.platform === platform &&
          j.date === date &&
          j.payment === payVal &&
          j.distance === distVal &&
          j.hours_worked === hrsVal,
      );
      if (dup) {
        setDuplicateConfirmed(true);
        toast.warning(t("add.duplicateWarn"));
        return;
      }
    }

    setSaving(true);
    try {
      const result = await addJob({
        gig_type: gigType,
        platform,
        role: role || gigType,
        hours_worked: hrsVal,
        payment: payVal,
        distance: distVal,
        date,
        time_of_day: timeOfDay as TimeOfDay,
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
        <SectionCard title={t("add.scanTitle")} description={t("add.scanDesc")}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/35 bg-primary-soft/50 px-5 py-4 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-within:ring-2 focus-within:ring-ring sm:flex-1">
              {scanning ? (
                <>
                  <Loader2 className="size-4 animate-spin" />{" "}
                  {t("add.scanning").replace("{pct}", String(scanProgress))}
                </>
              ) : (
                <>
                  <Upload className="size-4" /> {t("add.uploadBtn")}
                </>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-label={t("add.uploadBtn")}
                onChange={handleScreenshot}
                disabled={scanning}
                className="sr-only"
              />
            </label>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <ScanLine className="size-4 shrink-0 text-primary" />
              <span>{t("add.ocrPrivacy")}</span>
            </div>
          </div>
          {ocrError ? (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-warning/30 bg-warning-soft px-3.5 py-2.5 text-xs font-medium text-warning"
            >
              {ocrError}
            </p>
          ) : null}
          {ocrSummary ? (
            <p
              role="status"
              className="mt-3 rounded-xl border border-success/30 bg-success-soft px-3.5 py-2.5 text-xs font-medium text-success"
            >
              {ocrSummary}
            </p>
          ) : null}
          {previewUrl ? (
            <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-border bg-secondary p-3 sm:flex-row sm:items-start">
              <img
                src={previewUrl}
                alt={t("add.previewTitle")}
                className="max-h-48 w-auto rounded-xl border border-border object-contain bg-card"
              />
              <div className="flex flex-1 flex-col gap-2">
                <p className="text-xs font-semibold">{t("add.previewTitle")}</p>
                <p className="text-xs text-muted-foreground">{t("add.previewDesc")}</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="w-fit rounded-xl bg-card"
                  onClick={() => {
                    URL.revokeObjectURL(previewUrl);
                    setPreviewUrl("");
                    setOcrText("");
                    setOcrSummary("");
                    setOcrError("");
                  }}
                >
                  {t("add.clearPreview")}
                </Button>
              </div>
            </div>
          ) : null}
          {ocrText ? (
            <details className="mt-3 rounded-xl bg-secondary p-3 text-xs">
              <summary className="cursor-pointer font-medium">{t("add.rawText")}</summary>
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
                    {t("add.liveFairness")}
                  </span>
                  <Badge
                    variant={
                      fairnessPreview.status === "Possible Underpayment"
                        ? "destructive"
                        : "secondary"
                    }
                    className="rounded-full"
                  >
                    {fairnessPreview.status === "Possible Underpayment"
                      ? t("common.underpaid")
                      : t("common.fair")}
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {fairnessPreview.formulaLabel}
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {t("add.expectedVsEntered")
                    .replace("{expected}", formatINR(fairnessPreview.expectedPayment))
                    .replace("{entered}", formatINR(Number(amount) || 0))}
                </p>
              </div>
            ) : null}

            {safetyPreview ? (
              <div className="rounded-3xl border border-border bg-card p-4 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <ShieldCheck className="size-4 text-primary" />
                    {t("add.liveSafety")}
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
                    {t("unsafe.scoreBadge")
                      .replace("{score}", String(safetyPreview.score))
                      .replace(
                        "{risk}",
                        safetyPreview.riskLevel === "High"
                          ? t("common.riskHigh")
                          : safetyPreview.riskLevel === "Moderate"
                            ? t("common.riskModerate")
                            : t("common.riskLow"),
                      )}
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {t("unsafe.heuristicNote")}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Manual Form */}
        <SectionCard title={t("add.jobDetails")}>
          <form onSubmit={onSubmit} noValidate className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label id="gigTypeLabel" htmlFor="gigTypeSelect">
                  {t("add.gigType")}
                </Label>
                <Select
                  value={gigType}
                  onValueChange={(v) => {
                    setGigType(v);
                    setDuplicateConfirmed(false);
                    if (fieldErrors["gigType"]) setFieldErrors((p) => ({ ...p, gigType: "" }));
                  }}
                >
                  <SelectTrigger
                    id="gigTypeSelect"
                    aria-labelledby="gigTypeLabel"
                    aria-invalid={Boolean(fieldErrors["gigType"])}
                    className="h-12 w-full rounded-xl"
                  >
                    <SelectValue placeholder={t("add.selectGigType")} />
                  </SelectTrigger>
                  <SelectContent>
                    {workCategories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {t(`gig.${c}`, c)} ({isDistanceBasedGig(c) ? t("add.perKm") : t("add.perHr")})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors["gigType"] ? (
                  <p role="alert" className="text-xs text-destructive">
                    {fieldErrors["gigType"]}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label id="platformLabel" htmlFor="platformSelect">
                  {t("add.platform")}
                </Label>
                <Select
                  value={platform}
                  onValueChange={(v) => {
                    setPlatform(v);
                    setDuplicateConfirmed(false);
                    if (fieldErrors["platform"]) setFieldErrors((p) => ({ ...p, platform: "" }));
                  }}
                >
                  <SelectTrigger
                    id="platformSelect"
                    aria-labelledby="platformLabel"
                    aria-invalid={Boolean(fieldErrors["platform"])}
                    className="h-12 w-full rounded-xl"
                  >
                    <SelectValue placeholder={t("add.selectPlatform")} />
                  </SelectTrigger>
                  <SelectContent>
                    {platforms.map((p) => (
                      <SelectItem key={p.id} value={p.name}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors["platform"] ? (
                  <p role="alert" className="text-xs text-destructive">
                    {fieldErrors["platform"]}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">{t("add.amount")}</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0"
                  max="500000"
                  required
                  aria-invalid={Boolean(fieldErrors["amount"])}
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setDuplicateConfirmed(false);
                    if (fieldErrors["amount"]) setFieldErrors((p) => ({ ...p, amount: "" }));
                  }}
                  placeholder={t("add.placeholderAmount")}
                  className="h-12 rounded-xl"
                />
                {fieldErrors["amount"] ? (
                  <p role="alert" className="text-xs text-destructive">
                    {fieldErrors["amount"]}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="distance">
                  {gigType && isDistanceBasedGig(gigType)
                    ? t("add.distanceUsed")
                    : t("add.distanceOpt")}
                </Label>
                <Input
                  id="distance"
                  type="number"
                  step="0.1"
                  min="0"
                  max="2000"
                  required={Boolean(gigType && isDistanceBasedGig(gigType))}
                  aria-invalid={Boolean(fieldErrors["distance"])}
                  value={distance}
                  onChange={(e) => {
                    setDistance(e.target.value);
                    setDuplicateConfirmed(false);
                    if (fieldErrors["distance"]) setFieldErrors((p) => ({ ...p, distance: "" }));
                  }}
                  placeholder={t("add.placeholderDistance")}
                  className="h-12 rounded-xl"
                />
                {fieldErrors["distance"] ? (
                  <p role="alert" className="text-xs text-destructive">
                    {fieldErrors["distance"]}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="hours">
                  {gigType && !isDistanceBasedGig(gigType) ? t("add.hoursUsed") : t("add.hours")}
                </Label>
                <Input
                  id="hours"
                  type="number"
                  step="0.25"
                  min="0.25"
                  max="24"
                  required
                  aria-invalid={Boolean(fieldErrors["hours"])}
                  value={hours}
                  onChange={(e) => {
                    setHours(e.target.value);
                    setDuplicateConfirmed(false);
                    if (fieldErrors["hours"]) setFieldErrors((p) => ({ ...p, hours: "" }));
                  }}
                  placeholder={t("add.placeholderHours")}
                  className="h-12 rounded-xl"
                />
                {fieldErrors["hours"] ? (
                  <p role="alert" className="text-xs text-destructive">
                    {fieldErrors["hours"]}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">{t("add.date")}</Label>
                <Input
                  id="date"
                  type="date"
                  required
                  aria-invalid={Boolean(fieldErrors["date"])}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setDuplicateConfirmed(false);
                    if (fieldErrors["date"]) setFieldErrors((p) => ({ ...p, date: "" }));
                  }}
                  className="h-12 rounded-xl"
                />
                {fieldErrors["date"] ? (
                  <p role="alert" className="text-xs text-destructive">
                    {fieldErrors["date"]}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label id="timeOfDayLabel" htmlFor="timeOfDaySelect">
                  {t("add.timeOfDay")}
                </Label>
                <Select
                  value={timeOfDay}
                  onValueChange={(v) => {
                    setTimeOfDay(v as TimeOfDay);
                    if (fieldErrors["timeOfDay"]) setFieldErrors((p) => ({ ...p, timeOfDay: "" }));
                  }}
                >
                  <SelectTrigger
                    id="timeOfDaySelect"
                    aria-labelledby="timeOfDayLabel"
                    aria-invalid={Boolean(fieldErrors["timeOfDay"])}
                    className="h-12 w-full rounded-xl"
                  >
                    <SelectValue placeholder={t("add.selectShift")} />
                  </SelectTrigger>
                  <SelectContent>
                    {TIME_OF_DAY_OPTIONS.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {t(`shift.${opt}`, opt)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors["timeOfDay"] ? (
                  <p role="alert" className="text-xs text-destructive">
                    {fieldErrors["timeOfDay"]}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">{t("add.location")}</Label>
                <Input
                  id="location"
                  list="gigshield-areas"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={t("add.placeholderLocation")}
                  className="h-12 rounded-xl"
                />
                <datalist id="gigshield-areas">
                  {safetyAreas.map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="role">{t("add.role")}</Label>
                <Input
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder={t("add.placeholderRole")}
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
                placeholder={t("add.placeholderNotes")}
                className="rounded-2xl"
              />
            </div>

            <Button type="submit" disabled={saving} className="h-12 w-full rounded-xl text-base">
              {saving ? t("add.saving") : t("add.save")}
            </Button>
          </form>
        </SectionCard>

        <SectionCard title={t("fairness.howTitle")} description={t("fairness.howDesc")}>
          <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-muted-foreground">
            <li>{t("fairness.distanceRule")}</li>
            <li>{t("fairness.hourlyRule")}</li>
            <li>{t("fairness.thresholdRule")}</li>
            <li>{t("fairness.limitsRule")}</li>
          </ul>
        </SectionCard>
      </div>
    </AppShell>
  );
}
