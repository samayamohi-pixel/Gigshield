import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Copy,
  LocateFixed,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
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
import {
  evaluateSafetyLocal,
  fetchProfile,
  isDemoTrustedContact,
  saveProfile,
  type SafetyResult,
} from "@/lib/api";
import { generateUnsafeAlert, generateUnsafeReport } from "@/lib/ai";
import { safetyAreas, TIME_OF_DAY_OPTIONS, type TimeOfDay, type WorkerProfile } from "@/lib/mock-data";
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
  const [profile, setProfile] = useState<WorkerProfile | null>(null);
  const [contactName, setContactName] = useState("Asha Kumar");
  const [contactPhone, setContactPhone] = useState("+91 98765 00000");
  const [workerName, setWorkerName] = useState("Ravi Kumar");
  const [editingContact, setEditingContact] = useState(false);

  // Draft alert (never sent automatically)
  const [alertLoc, setAlertLoc] = useState("Whitefield, Bengaluru");
  const [alertDetails, setAlertDetails] = useState("");
  const [alertDraft, setAlertDraft] = useState("");
  const [alertProvider, setAlertProvider] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [smsUrl, setSmsUrl] = useState("");
  const [locating, setLocating] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<"idle" | "granted" | "unavailable">("idle");

  // Heuristic route safety estimator
  const [checkArea, setCheckArea] = useState("Electronic City");
  const [checkTime, setCheckTime] = useState<TimeOfDay>("Night");
  const [safetyResult, setSafetyResult] = useState<SafetyResult>(() =>
    evaluateSafetyLocal("Electronic City", "Night"),
  );

  // Incident report draft
  const [issue, setIssue] = useState("");
  const [incDesc, setIncDesc] = useState("");
  const [reportDraft, setReportDraft] = useState("");

  useEffect(() => {
    fetchProfile().then((p) => {
      setProfile(p);
      setWorkerName(p.full_name);
      setContactName(p.trusted_contact_name || "");
      setContactPhone(p.trusted_contact_phone || "");
    });
  }, []);

  const usingDemoContact = isDemoTrustedContact(contactName, contactPhone);

  const saveContactInline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const updated = await saveProfile({
      ...profile,
      trusted_contact_name: contactName.trim(),
      trusted_contact_phone: contactPhone.trim(),
    });
    setProfile(updated);
    setEditingContact(false);
    toast.success(t("profile.save"));
  };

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
        toast.success(t("unsafe.gpsObtained"));
      } else {
        setGpsStatus("unavailable");
      }
    } catch {
      setGpsStatus("unavailable");
      toast.info(t("unsafe.gpsDenied"));
    } finally {
      const res = await generateUnsafeAlert({
        location: resolvedLoc,
        details: alertDetails,
        contactName: contactName || "Trusted Contact",
        contactPhone,
        language,
      });
      setAlertDraft(res.alertDraft);
      setAlertProvider(res.provider);
      setWhatsappUrl(res.whatsappUrl);
      setSmsUrl(res.smsUrl);
      setLocating(false);
    }
  };

  const copyAlert = async () => {
    await navigator.clipboard.writeText(alertDraft);
    toast.success(t("common.copied"));
  };

  useEffect(() => {
    setSafetyResult(evaluateSafetyLocal(checkArea, checkTime));
  }, [checkArea, checkTime]);

  const handleIncidentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const doc = await generateUnsafeReport({
      issue: issue.trim() || t("unsafe.incidentDefault"),
      location: alertLoc,
      description: incDesc || t("unsafe.incidentDefault"),
      workerName,
      language,
    });
    setReportDraft(doc);
    toast.success(t("unsafe.reportTitle"));
  };

  const riskLabel =
    safetyResult.riskLevel === "High"
      ? t("common.riskHigh")
      : safetyResult.riskLevel === "Moderate"
        ? t("common.riskModerate")
        : t("common.riskLow");

  return (
    <AppShell title={t("unsafe.title")} subtitle={t("unsafe.subtitle")}>
      <div className="space-y-6">
        {/* Emergency Draft Builder */}
        <SectionCard
          title={t("unsafe.emergencyTitle")}
          description={t("unsafe.emergencyDesc")
            .replace("{name}", contactName || "—")
            .replace("{phone}", contactPhone || "—")}
          className="border-destructive/30 bg-destructive/5"
          action={
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setEditingContact((v) => !v)}
              className="rounded-xl bg-card"
            >
              {t("unsafe.editContact")}
            </Button>
          }
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="rounded-full text-[11px]">
                {t("unsafe.draftOnlyBadge")}
              </Badge>
            </div>

            {usingDemoContact ? (
              <div
                role="status"
                className="flex flex-wrap items-center gap-2 rounded-2xl border border-warning/30 bg-warning-soft px-3.5 py-2.5 text-xs text-foreground"
              >
                <AlertTriangle className="size-4 shrink-0 text-warning" />
                <span>{t("unsafe.demoContactWarn")}</span>
                <Link to="/profile" className="font-semibold text-primary hover:underline">
                  {t("nav.profile")}
                </Link>
              </div>
            ) : null}

            {editingContact ? (
              <form
                onSubmit={saveContactInline}
                className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-3"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="inlineTcName">{t("profile.contactName")}</Label>
                  <Input
                    id="inlineTcName"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="h-10 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="inlineTcPhone">{t("profile.contactPhone")}</Label>
                  <Input
                    id="inlineTcPhone"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="h-10 rounded-xl"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <Button type="submit" className="h-10 flex-1 rounded-xl">
                    {t("profile.save")}
                  </Button>
                </div>
              </form>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="alertLoc">{t("unsafe.locationLabel")}</Label>
                <Input
                  id="alertLoc"
                  value={alertLoc}
                  onChange={(e) => setAlertLoc(e.target.value)}
                  className="h-11 rounded-xl bg-card"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="alertNote">{t("unsafe.noteLabel")}</Label>
                <Input
                  id="alertNote"
                  value={alertDetails}
                  onChange={(e) => setAlertDetails(e.target.value)}
                  placeholder={t("unsafe.placeholderNote")}
                  className="h-11 rounded-xl bg-card"
                />
              </div>
            </div>

            <Button
              type="button"
              variant="destructive"
              onClick={grabGpsAndDraft}
              disabled={locating}
              className="h-14 w-full rounded-2xl text-sm font-bold shadow-sm sm:text-base"
            >
              {locating ? (
                <>
                  <LocateFixed className="size-5 animate-pulse" /> {t("unsafe.locating")}
                </>
              ) : (
                <>
                  <ShieldAlert className="size-5" /> {t("unsafe.tapButton")}
                </>
              )}
            </Button>

            {alertDraft ? (
              <div
                aria-live="polite"
                className="space-y-3 rounded-2xl border border-border bg-card p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {t("unsafe.disclaimer")}{" "}
                    {gpsStatus === "granted" ? t("unsafe.gpsObtained") : t("unsafe.gpsFallback")}
                  </p>
                  {alertProvider ? (
                    <Badge
                      variant={alertProvider === "groq" ? "secondary" : "outline"}
                      className="rounded-full text-[11px]"
                    >
                      {alertProvider === "groq" ? t("common.aiGenerated") : t("common.dataSummary")}
                    </Badge>
                  ) : null}
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{alertDraft}</p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild className="rounded-xl bg-success hover:bg-success/90">
                    <a href={whatsappUrl} target="_blank" rel="noreferrer">
                      <MessageCircle className="size-4" /> {t("unsafe.openWhatsapp")}
                    </a>
                  </Button>
                  <Button asChild variant="outline" className="rounded-xl">
                    <a href={smsUrl}>
                      <Smartphone className="size-4" /> {t("unsafe.openSms")}
                    </a>
                  </Button>
                  <Button variant="outline" onClick={copyAlert} className="rounded-xl">
                    <Copy className="size-4" /> {t("unsafe.copyAlert")}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setAlertDraft("");
                      setAlertProvider("");
                      setGpsStatus("idle");
                    }}
                    className="rounded-xl text-muted-foreground"
                  >
                    {t("unsafe.cancelDraft")}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </SectionCard>

        {/* Heuristic Route Safety Estimator */}
        <SectionCard title={t("unsafe.routeChecker")} description={t("unsafe.heuristicNote")}>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="saArea">{t("unsafe.areaLabel")}</Label>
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
              <Label id="saTimeLabel" htmlFor="saTimeSelect">
                {t("unsafe.timeLabel")}
              </Label>
              <Select value={checkTime} onValueChange={(v) => setCheckTime(v as TimeOfDay)}>
                <SelectTrigger
                  id="saTimeSelect"
                  aria-labelledby="saTimeLabel"
                  className="h-11 rounded-xl"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIME_OF_DAY_OPTIONS.map((tOpt) => (
                    <SelectItem key={tOpt} value={tOpt}>
                      {t(`shift.${tOpt}`, tOpt)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button
                onClick={() => setSafetyResult(evaluateSafetyLocal(checkArea, checkTime))}
                className="h-11 w-full rounded-xl"
              >
                {t("unsafe.checkBtn")}
              </Button>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-border bg-secondary p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-primary" />
                <span className="font-semibold">
                  {safetyResult.area} · {t(`shift.${safetyResult.timeOfDay}`, safetyResult.timeOfDay)}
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
                className="rounded-full px-3 py-1 text-sm"
              >
                {t("unsafe.scoreBadge")
                  .replace("{score}", String(safetyResult.score))
                  .replace("{risk}", riskLabel)}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {t("unsafe.inputsLine")
                .replace("{lighting}", t(`safety.lighting${safetyResult.lighting}`, safetyResult.lighting))
                .replace("{traffic}", t(`safety.traffic${safetyResult.traffic}`, safetyResult.traffic))
                .replace("{window}", safetyResult.timeWindow)}
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
              {safetyResult.timeOfDay === "Night" ? <li>{t("safety.tipNight")}</li> : null}
              {safetyResult.timeOfDay === "Evening" ? <li>{t("safety.tipEvening")}</li> : null}
              <li>
                {safetyResult.riskLevel === "High"
                  ? t("safety.tipHigh")
                  : safetyResult.riskLevel === "Moderate"
                    ? t("safety.tipModerate")
                    : t("safety.tipLow")}
              </li>
            </ul>
          </div>
        </SectionCard>

        {/* Formal Safety Incident Report Draft */}
        <SectionCard title={t("unsafe.incidentTitle")}>
          <form onSubmit={handleIncidentSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="incIssue">{t("unsafe.incidentCategory")}</Label>
              <Input
                id="incIssue"
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                placeholder={t("unsafe.incidentDefault")}
                className="h-11 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="incDesc">{t("unsafe.whatHappened")}</Label>
              <Textarea
                id="incDesc"
                rows={3}
                value={incDesc}
                onChange={(e) => setIncDesc(e.target.value)}
                placeholder={t("unsafe.placeholderDesc")}
                className="rounded-2xl"
              />
            </div>
            <Button type="submit" variant="outline" className="h-11 rounded-xl">
              {t("unsafe.draftReportBtn")}
            </Button>
          </form>
        </SectionCard>

        {reportDraft ? (
          <GeneratedDocCard
            title={t("unsafe.reportTitle")}
            content={reportDraft}
            filename="gigshield-safety-report.txt"
          />
        ) : null}
      </div>
    </AppShell>
  );
}
