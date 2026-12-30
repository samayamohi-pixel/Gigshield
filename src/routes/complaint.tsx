import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock, Mail, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/AppShell";
import { SectionCard } from "@/components/common/SectionCard";
import { GeneratedDocCard } from "@/components/common/GeneratedDocCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { complaintTypes, platforms, workCategories } from "@/lib/mock-data";
import { generateComplaint } from "@/lib/ai";
import { fetchProfile, toLocalDateKey } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";

type ComplaintSearch = {
  platform?: string | undefined;
  gigType?: string | undefined;
  date?: string | undefined;
  actualFare?: string | undefined;
  expectedFare?: string | undefined;
  distance?: string | undefined;
  hoursWorked?: string | undefined;
};

export const Route = createFileRoute("/complaint")({
  validateSearch: (search: Record<string, unknown>): ComplaintSearch => ({
    platform: typeof search["platform"] === "string" ? search["platform"] : undefined,
    gigType: typeof search["gigType"] === "string" ? search["gigType"] : undefined,
    date: typeof search["date"] === "string" ? search["date"] : undefined,
    actualFare: typeof search["actualFare"] === "string" ? search["actualFare"] : undefined,
    expectedFare: typeof search["expectedFare"] === "string" ? search["expectedFare"] : undefined,
    distance: typeof search["distance"] === "string" ? search["distance"] : undefined,
    hoursWorked: typeof search["hoursWorked"] === "string" ? search["hoursWorked"] : undefined,
  }),
  head: () => ({
    meta: [{ title: "Complaint Generator — GigShield" }],
  }),
  component: ComplaintPage,
});

type TrackedComplaint = {
  id: string;
  platform: string;
  gigType: string;
  issueType: string;
  jobDate: string;
  sentAt: string;
  status: "sent" | "resolved";
  message: string;
};

const COMPLAINTS_STORAGE_KEY = "gigshield_complaints_v1";

function loadTrackedComplaints(): TrackedComplaint[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(COMPLAINTS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TrackedComplaint[]) : [];
  } catch {
    return [];
  }
}

function saveTrackedComplaints(items: TrackedComplaint[]) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(COMPLAINTS_STORAGE_KEY, JSON.stringify(items));
  }
}

function ComplaintPage() {
  const search = Route.useSearch();
  const { t, language } = useLanguage();

  const [platform, setPlatform] = useState(search.platform || "Swiggy");
  const [gigType, setGigType] = useState(search.gigType || "Food Delivery");
  const [type, setType] = useState("Payment Issue");
  const [date, setDate] = useState(search.date || toLocalDateKey());
  const [actualFare, setActualFare] = useState(search.actualFare || "");
  const [expectedFare, setExpectedFare] = useState(search.expectedFare || "");
  const [distance, setDistance] = useState(search.distance || "");
  const [hoursWorked, setHoursWorked] = useState(search.hoursWorked || "");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [workerName, setWorkerName] = useState("Gig Worker");
  const [draft, setDraft] = useState("");
  const [draftProvider, setDraftProvider] = useState("");
  const [generating, setGenerating] = useState(false);
  const [tracked, setTracked] = useState<TrackedComplaint[]>([]);
  const reqIdRef = useRef(0);

  // Keep form synced when navigating from different flagged-job links
  useEffect(() => {
    if (search.platform) setPlatform(search.platform);
    if (search.gigType) setGigType(search.gigType);
    if (search.date) setDate(search.date);
    if (search.actualFare !== undefined) setActualFare(search.actualFare);
    if (search.expectedFare !== undefined) setExpectedFare(search.expectedFare);
    if (search.distance !== undefined) setDistance(search.distance);
    if (search.hoursWorked !== undefined) setHoursWorked(search.hoursWorked);
  }, [
    search.platform,
    search.gigType,
    search.date,
    search.actualFare,
    search.expectedFare,
    search.distance,
    search.hoursWorked,
  ]);

  useEffect(() => {
    setTracked(loadTrackedComplaints());
    fetchProfile().then((p) => {
      if (p.full_name) setWorkerName(p.full_name);
    });
  }, []);

  const getEscalationCountdown = (sentAt: string): { label: string; due: boolean } => {
    const deadline = new Date(sentAt).getTime() + 48 * 60 * 60 * 1000;
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) return { label: t("complaint.dueNow"), due: true };
    const hrs = Math.ceil(remainingMs / (60 * 60 * 1000));
    return { label: t("complaint.hoursLeft").replace("{hrs}", String(hrs)), due: false };
  };

  const markComplaintSent = () => {
    if (!draft) return;
    const item: TrackedComplaint = {
      id: `cmp-${Date.now()}`,
      platform,
      gigType,
      issueType: type,
      jobDate: date,
      sentAt: new Date().toISOString(),
      status: "sent",
      message: draft,
    };
    const next = [item, ...tracked];
    setTracked(next);
    saveTrackedComplaints(next);
    toast.success(t("complaint.track48"));
  };

  const toggleComplaintResolved = (id: string) => {
    const next = tracked.map((c) =>
      c.id === id
        ? { ...c, status: c.status === "resolved" ? ("sent" as const) : ("resolved" as const) }
        : c,
    );
    setTracked(next);
    saveTrackedComplaints(next);
  };

  const deleteTrackedComplaint = (id: string) => {
    const next = tracked.filter((c) => c.id !== id);
    setTracked(next);
    saveTrackedComplaints(next);
  };

  const mailtoUrl = draft
    ? `mailto:?subject=${encodeURIComponent(`${platform} Support — ${type} (${date})`)}&body=${encodeURIComponent(draft)}`
    : "#";

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const myId = ++reqIdRef.current;
    setGenerating(true);
    try {
      const res = await generateComplaint({
        platform,
        gigType,
        type,
        date,
        actualFare,
        expectedFare,
        distance,
        hoursWorked,
        description,
        notes,
        workerName,
        language,
      });
      if (myId !== reqIdRef.current) return;
      setDraft(res.text);
      setDraftProvider(res.provider);
      toast.success(t("complaint.disclaimer"));
    } finally {
      if (myId === reqIdRef.current) setGenerating(false);
    }
  };

  return (
    <AppShell title={t("complaint.title")} subtitle={t("complaint.subtitle")}>
      <div className="space-y-6">
        <SectionCard title={t("complaint.detailsTitle")}>
          <form onSubmit={handleGenerate} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label id="cPlatformLabel" htmlFor="cPlatformSelect">
                  {t("complaint.platform")}
                </Label>
                <Select value={platform} onValueChange={setPlatform}>
                  <SelectTrigger
                    id="cPlatformSelect"
                    aria-labelledby="cPlatformLabel"
                    className="h-11 rounded-xl"
                  >
                    <SelectValue />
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
                <Label id="cGigTypeLabel" htmlFor="cGigTypeSelect">
                  {t("complaint.gigType")}
                </Label>
                <Select value={gigType} onValueChange={setGigType}>
                  <SelectTrigger
                    id="cGigTypeSelect"
                    aria-labelledby="cGigTypeLabel"
                    className="h-11 rounded-xl"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {workCategories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {t(`gig.${c}`, c)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label id="cIssueTypeLabel" htmlFor="cIssueTypeSelect">
                  {t("complaint.issueType")}
                </Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger
                    id="cIssueTypeSelect"
                    aria-labelledby="cIssueTypeLabel"
                    className="h-11 rounded-xl"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {complaintTypes.map((c) => (
                      <SelectItem key={c} value={c}>
                        {t(`issue.${c}`, c)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="cDate">{t("complaint.jobDate")}</Label>
                <Input
                  id="cDate"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cActual">{t("complaint.actualFare")}</Label>
                <Input
                  id="cActual"
                  type="number"
                  step="0.01"
                  value={actualFare}
                  onChange={(e) => setActualFare(e.target.value)}
                  placeholder="145"
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cExpected">{t("complaint.expectedFare")}</Label>
                <Input
                  id="cExpected"
                  type="number"
                  step="0.01"
                  value={expectedFare}
                  onChange={(e) => setExpectedFare(e.target.value)}
                  placeholder="194"
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cDist">{t("complaint.distanceOpt")}</Label>
                <Input
                  id="cDist"
                  type="number"
                  step="0.1"
                  value={distance}
                  onChange={(e) => setDistance(e.target.value)}
                  placeholder="22"
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cHrs">{t("complaint.hoursOpt")}</Label>
                <Input
                  id="cHrs"
                  type="number"
                  step="0.25"
                  value={hoursWorked}
                  onChange={(e) => setHoursWorked(e.target.value)}
                  placeholder="4"
                  className="h-11 rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="cDesc">{t("complaint.contextOpt")}</Label>
              <Textarea
                id="cDesc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t("complaint.placeholderContext")}
                className="rounded-2xl"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cNotes">{t("complaint.notesOpt")}</Label>
              <Input
                id="cNotes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t("complaint.placeholderNotes")}
                className="h-11 rounded-xl"
              />
            </div>

            <Button type="submit" disabled={generating} className="h-12 w-full rounded-xl">
              {generating ? t("complaint.generating") : t("complaint.generate")}
            </Button>
          </form>
        </SectionCard>

        {draft ? (
          <GeneratedDocCard
            title={t("complaint.disclaimer")}
            content={draft}
            filename={`gigshield-complaint-${platform.toLowerCase()}.txt`}
            badge={
              draftProvider ? (
                <Badge
                  variant={draftProvider === "groq" ? "secondary" : "outline"}
                  className="rounded-full text-[11px]"
                >
                  {draftProvider === "groq" ? t("common.aiGenerated") : t("common.dataSummary")}
                </Badge>
              ) : null
            }
            actions={
              <>
                <Button asChild variant="outline" className="h-11 flex-1 rounded-xl sm:flex-none">
                  <a href={mailtoUrl}>
                    <Mail className="size-4" /> {t("complaint.openEmail")}
                  </a>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={markComplaintSent}
                  className="h-11 flex-1 rounded-xl sm:flex-none"
                >
                  <Clock className="size-4" /> {t("complaint.track48")}
                </Button>
              </>
            }
          />
        ) : null}

        {tracked.length > 0 ? (
          <SectionCard
            title={t("complaint.trackerTitle")}
            description={t("complaint.trackerDesc")}
          >
            <div className="divide-y divide-border">
              {tracked.map((item) => {
                const timer = getEscalationCountdown(item.sentAt);
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{item.platform}</span>
                        <Badge variant="outline" className="rounded-full text-[11px]">
                          {t(`issue.${item.issueType}`, item.issueType)}
                        </Badge>
                        <Badge
                          variant={
                            item.status === "resolved"
                              ? "secondary"
                              : timer.due
                                ? "destructive"
                                : "outline"
                          }
                          className="rounded-full text-[11px]"
                        >
                          {item.status === "resolved" ? t("complaint.resolved") : timer.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {item.jobDate} ·{" "}
                        {new Date(item.sentAt).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleComplaintResolved(item.id)}
                        className="rounded-xl"
                      >
                        <CheckCircle2 className="size-3.5" />
                        {item.status === "resolved"
                          ? t("complaint.reopen")
                          : t("complaint.markResolved")}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={t("history.deleteAria")}
                        onClick={() => deleteTrackedComplaint(item.id)}
                        className="rounded-xl text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionCard>
        ) : null}
      </div>
    </AppShell>
  );
}
