import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Copy, LocateFixed, MessageCircle, ShieldAlert, ShieldCheck, Smartphone } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/AppShell";
import { SectionCard } from "@/components/common/SectionCard";
import { GeneratedDocCard } from "@/components/common/GeneratedDocCard";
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
import { evaluateSafetyLocal, fetchProfile, type SafetyResult } from "@/lib/api";
import { generateUnsafeAlert, generateUnsafeReport } from "@/lib/ai";
import { safetyAreas, TIME_OF_DAY_OPTIONS, type TimeOfDay } from "@/lib/mock-data";
import { useLanguage } from "@/lib/i18n";

type UnsafeSearch = {
  autotrigger?: string | undefined;
};

export const Route = createFileRoute("/unsafe-report")({
  validateSearch: (search: Record<string, unknown>): UnsafeSearch => ({
    autotrigger: typeof search["autotrigger"] === "string" ? search["autotrigger"] : undefined,
  }),
  head: () => ({
    meta: [{ title: "Unsafe Report & Safety — GigShield" }],
  }),
  component: UnsafeReportPage,
});

function UnsafeReportPage() {
  const { t, language } = useLanguage();
  const [contactName, setContactName] = useState("Asha Kumar");
  const [contactPhone, setContactPhone] = useState("+91 98765 00000");
  const [workerName, setWorkerName] = useState("Ravi Kumar");

  // 1-tap unsafe alert
  const [alertLoc, setAlertLoc] = useState("Whitefield, Bengaluru");
  const [alertDetails, setAlertDetails] = useState("");
  const [alertDraft, setAlertDraft] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [smsUrl, setSmsUrl] = useState("");
  const [locating, setLocating] = useState(false);

  // Route safety checker
  const [checkArea, setCheckArea] = useState("Electronic City");
  const [checkTime, setCheckTime] = useState<TimeOfDay>("Night");
  const [safetyResult, setSafetyResult] = useState<SafetyResult>(() =>
    evaluateSafetyLocal("Electronic City", "Night"),
  );

  // Incident report
  const [issue, setIssue] = useState("Unsafe route / Poor lighting");
  const [incDesc, setIncDesc] = useState("");
  const [reportDraft, setReportDraft] = useState("");

  const [gpsStatus, setGpsStatus] = useState<"idle" | "granted" | "unavailable">("idle");

  useEffect(() => {
    fetchProfile().then((p) => {
      setWorkerName(p.full_name);
      if (p.trusted_contact_name) setContactName(p.trusted_contact_name);
      if (p.trusted_contact_phone) setContactPhone(p.trusted_contact_phone);
    });
  }, []);

  const grabGpsAndDraft = async () => {
    setLocating(true);
    let resolvedLoc = alertLoc;
    try {
      if ("geolocation" in navigator) {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 6000 }),
        );
        const { latitude, longitude } = pos.coords;
        resolvedLoc = `https://maps.google.com/?q=${latitude.toFixed(5)},${longitude.toFixed(5)}`;
        setAlertLoc(resolvedLoc);
        setGpsStatus("granted");
        toast.success("Location coordinates captured (review draft before sending).");
      } else {
        setGpsStatus("unavailable");
      }
    } catch {
      setGpsStatus("unavailable");
      toast.info("GPS permission unavailable — using the manual location text entered above.");
    } finally {
      const res = await generateUnsafeAlert({
        location: resolvedLoc,
        details: alertDetails,
        contactName,
        contactPhone,
        language,
      });
      setAlertDraft(res.alertDraft);
      setWhatsappUrl(res.whatsappUrl);
      setSmsUrl(res.smsUrl);
      if (res.smsSent) {
        toast.success(`Emergency SMS sent automatically to ${contactName} via Twilio!`);
      }
      setLocating(false);
    }
  };

  const copyAlert = async () => {
    await navigator.clipboard.writeText(alertDraft);
    toast.success("Alert message copied!");
  };

  // Recalculate safety score automatically whenever area or shift changes
  useEffect(() => {
    setSafetyResult(evaluateSafetyLocal(checkArea, checkTime));
  }, [checkArea, checkTime]);

  const handleCheckSafety = () => {
    setSafetyResult(evaluateSafetyLocal(checkArea, checkTime));
  };

  const handleIncidentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const doc = await generateUnsafeReport({
      issue,
      location: alertLoc,
      description: incDesc || "Unsafe working condition encountered during shift.",
      workerName,
    });
    setReportDraft(doc);
    toast.success("Incident report generated.");
  };

  return (
    <AppShell
      title={t("unsafe.title")}
      subtitle={t("unsafe.subtitle")}
    >
      <div className="space-y-6">
        {/* 1-Tap Emergency Alert */}
        <SectionCard
          title="One-Tap Emergency Check-In"
          description={`Prepares a calm location-sharing alert for ${contactName} (${contactPhone}).`}
          className="border-destructive/30 bg-destructive/5"
        >
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="alertLoc">Location / Area</Label>
                <Input
                  id="alertLoc"
                  value={alertLoc}
                  onChange={(e) => setAlertLoc(e.target.value)}
                  className="h-11 rounded-xl bg-card"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="alertNote">Quick Note (optional)</Label>
                <Input
                  id="alertNote"
                  value={alertDetails}
                  onChange={(e) => setAlertDetails(e.target.value)}
                  placeholder="Vehicle number or landmark"
                  className="h-11 rounded-xl bg-card"
                />
              </div>
            </div>

            <Button
              type="button"
              variant="destructive"
              onClick={grabGpsAndDraft}
              disabled={locating}
              className="h-14 w-full rounded-2xl text-base font-bold shadow-sm"
            >
              {locating ? (
                <>
                  <LocateFixed className="size-5 animate-pulse" /> Capturing location & drafting alert...
                </>
              ) : (
                <>
                  <ShieldAlert className="size-5" /> {t("unsafe.tapButton")}
                </>
              )}
            </Button>

            {alertDraft ? (
              <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
                <p className="text-xs font-semibold text-muted-foreground">
                  Draft message — review before sending. Nothing is sent automatically.{" "}
                  {gpsStatus === "granted"
                    ? "(Includes browser GPS coordinates.)"
                    : "(Uses manual location text; GPS not captured.)"}
                </p>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{alertDraft}</p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild className="rounded-xl bg-success hover:bg-success/90">
                    <a href={whatsappUrl} target="_blank" rel="noreferrer">
                      <MessageCircle className="size-4" /> Open WhatsApp Draft
                    </a>
                  </Button>
                  <Button asChild variant="outline" className="rounded-xl">
                    <a href={smsUrl}>
                      <Smartphone className="size-4" /> Open SMS Draft
                    </a>
                  </Button>
                  <Button variant="outline" onClick={copyAlert} className="rounded-xl">
                    <Copy className="size-4" /> Copy Alert
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setAlertDraft("");
                      setGpsStatus("idle");
                    }}
                    className="rounded-xl text-muted-foreground"
                  >
                    Cancel / Clear Draft
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </SectionCard>

        {/* Route Safety Score Checker */}
        <SectionCard
          title={t("unsafe.routeChecker")}
          description="Heuristic proxy estimate based on area lighting, traffic, and shift timing — not a guarantee of safety."
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="saArea">Area / Zone</Label>
              <Input
                id="saArea"
                list="safety-zones"
                value={checkArea}
                onChange={(e) => setCheckArea(e.target.value)}
                className="h-11 rounded-xl"
              />
              <datalist id="safety-zones">
                {safetyAreas.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </div>
            <div className="space-y-2">
              <Label>Time of Day</Label>
              <Select value={checkTime} onValueChange={(v) => setCheckTime(v as TimeOfDay)}>
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIME_OF_DAY_OPTIONS.map((tOpt) => (
                    <SelectItem key={tOpt} value={tOpt}>
                      {tOpt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button onClick={handleCheckSafety} className="h-11 w-full rounded-xl">
                {t("unsafe.checkBtn")}
              </Button>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-border bg-secondary p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-primary" />
                <span className="font-semibold">
                  {safetyResult.area} · {safetyResult.timeOfDay}
                </span>
              </div>
              <Badge
                variant={
                  safetyResult.riskLevel === "High"
                    ? "destructive"
                    : safetyResult.riskLevel === "Moderate"
                      ? "outline"
                      : "secondary"
                }
                className="rounded-full text-sm px-3 py-1"
              >
                Score: {safetyResult.score}/100 ({safetyResult.riskLevel} Risk)
              </Badge>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Lighting: {safetyResult.lighting} · Traffic: {safetyResult.traffic} ·{" "}
              {safetyResult.timeWindow}
            </p>
            <p className="mt-1 text-sm">{safetyResult.summary}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
              {safetyResult.tips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        </SectionCard>

        {/* Formal Safety Incident Report */}
        <SectionCard title={t("unsafe.incidentTitle")}>
          <form onSubmit={handleIncidentSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="incIssue">Incident Category</Label>
              <Input
                id="incIssue"
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                className="h-11 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="incDesc">What happened?</Label>
              <Textarea
                id="incDesc"
                rows={3}
                value={incDesc}
                onChange={(e) => setIncDesc(e.target.value)}
                placeholder="Describe harassment, unlit road, accident hazard, or unsafe pickup..."
                className="rounded-2xl"
              />
            </div>
            <Button type="submit" variant="outline" className="h-11 rounded-xl">
              Draft Confidential Report
            </Button>
          </form>
        </SectionCard>

        {reportDraft ? (
          <GeneratedDocCard
            title="Safety Incident Report"
            content={reportDraft}
            filename="gigshield-safety-report.txt"
          />
        ) : null}
      </div>
    </AppShell>
  );
}
