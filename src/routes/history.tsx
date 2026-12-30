import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Pencil, Trash2, Users } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/AppShell";
import { SectionCard } from "@/components/common/SectionCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  evaluateFairnessLocal,
  fetchJobs,
  isSampleJob,
  removeJob,
  updateExistingJob,
} from "@/lib/api";
import {
  formatINR,
  platforms,
  TIME_OF_DAY_OPTIONS,
  workCategories,
  type CommunityBenchmark,
  type GigJob,
  type TimeOfDay,
} from "@/lib/mock-data";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [{ title: "Job History — GigShield" }],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const { t } = useLanguage();
  const [jobs, setJobs] = useState<GigJob[]>([]);
  const [benchmarks, setBenchmarks] = useState<CommunityBenchmark[]>([]);
  const [filter, setFilter] = useState<"all" | "underpaid" | "fair">("all");
  const [platformFilter, setPlatformFilter] = useState<string>("All");
  const [editing, setEditing] = useState<GigJob | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const payVal = Number(editing.payment);
    const distVal = Number(editing.distance);
    const hrsVal = Number(editing.hours_worked);
    if (Number.isNaN(payVal) || payVal < 0 || payVal > 500000) {
      toast.error(t("add.valAmount"));
      return;
    }
    if (Number.isNaN(hrsVal) || hrsVal < 0.25 || hrsVal > 24) {
      toast.error(t("add.valHours"));
      return;
    }
    if (Number.isNaN(distVal) || distVal < 0 || distVal > 2000) {
      toast.error(t("add.valDistanceOpt"));
      return;
    }
    setSavingEdit(true);
    try {
      await updateExistingJob(editing.id, {
        platform: editing.platform,
        gig_type: editing.gig_type,
        role: editing.role,
        payment: Number(editing.payment) || 0,
        distance: Number(editing.distance) || 0,
        hours_worked: Number(editing.hours_worked) || 0,
        date: editing.date,
        time_of_day: editing.time_of_day,
        location: editing.location,
        notes: editing.notes,
      });
      toast.success("Job updated — fairness & safety recalculated.");
      setEditing(null);
      await load();
    } catch {
      toast.error("Failed to update job.");
    } finally {
      setSavingEdit(false);
    }
  };

  const load = async () => {
    try {
      const res = await fetchJobs();
      setJobs(res.jobs);
      setBenchmarks(res.benchmarks);
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: string) => {
    await removeJob(id);
    toast.success("Job removed");
    load();
  };

  const uniquePlatforms = ["All", ...Array.from(new Set(jobs.map((j) => j.platform)))];

  const filtered = jobs.filter((j) => {
    if (filter === "underpaid" && j.status !== "Possible Underpayment") return false;
    if (filter === "fair" && j.status !== "Fair") return false;
    if (platformFilter !== "All" && j.platform !== platformFilter) return false;
    return true;
  });

  return (
    <AppShell
      title={t("history.title")}
      subtitle={t("history.subtitle")}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "underpaid", "fair"] as const).map((key) => (
            <Button
              key={key}
              size="sm"
              variant={filter === key ? "default" : "outline"}
              onClick={() => setFilter(key)}
              className="rounded-full"
            >
              {key === "all"
                ? t("history.all").replace("{count}", String(jobs.length))
                : key === "underpaid"
                  ? t("history.underpaidFilter").replace(
                      "{count}",
                      String(jobs.filter((j) => j.status === "Possible Underpayment").length),
                    )
                  : t("history.fairFilter").replace(
                      "{count}",
                      String(jobs.filter((j) => j.status === "Fair").length),
                    )}
            </Button>
          ))}
          <select
            aria-label={t("history.filterPlatform")}
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="h-9 rounded-full border border-border bg-card px-3 text-xs font-medium sm:ml-auto"
          >
            {uniquePlatforms.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <SectionCard
          title={
            dataLoading
              ? t("common.dataLoading")
              : t("history.loggedJobs").replace("{count}", String(filtered.length))
          }
        >
          {dataLoading ? (
            <div className="space-y-3" aria-busy="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-2xl bg-secondary" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-muted-foreground">{t("history.noMatch")}</p>
              <Button asChild className="mt-4 rounded-xl">
                <Link to="/add-work">{t("history.addFirst")}</Link>
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filtered.map((job) => {
                const isUnderpaid = job.status === "Possible Underpayment";
                const fairnessDetail = evaluateFairnessLocal(job);
                return (
                  <div
                    key={job.id}
                    className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{job.platform}</span>
                        <Badge variant="outline" className="rounded-full text-[11px]">
                          {t(`gig.${job.gig_type}`, job.gig_type)}
                        </Badge>
                        <Badge
                          variant={isUnderpaid ? "destructive" : "secondary"}
                          className="rounded-full text-[11px]"
                        >
                          {isUnderpaid ? (
                            <AlertTriangle className="mr-1 size-3" />
                          ) : (
                            <CheckCircle2 className="mr-1 size-3" />
                          )}
                          {isUnderpaid ? t("common.underpaid") : t("common.fair")}
                        </Badge>
                        <Badge variant="outline" className="rounded-full text-[10px]">
                          {isSampleJob(job) ? t("common.sample") : t("common.userAdded")}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {job.date} · {t(`shift.${job.time_of_day}`, job.time_of_day)} ·{" "}
                        {job.location || "General Area"} ·{" "}
                        {job.distance > 0 ? `${job.distance} km · ` : ""}
                        {job.hours_worked} {t("common.hrs")}
                        {job.safety_score !== undefined
                          ? ` · ${t("history.safetyHeuristic").replace("{score}", String(job.safety_score))}`
                          : ""}
                      </p>
                      <p className="text-[11px] text-primary/80">
                        {t("fairness.howTitle")}: {fairnessDetail.formulaLabel}
                      </p>
                      {job.notes ? (
                        <p className="text-xs italic text-muted-foreground">“{job.notes}”</p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-left sm:text-right">
                        <p className="text-base font-bold">{formatINR(job.payment)}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {t("history.formula")}: {formatINR(job.expected_payment)}
                          {job.community_average
                            ? ` · ${t("history.refBenchmark")}: ${formatINR(job.community_average)}`
                            : ""}
                        </p>
                      </div>
                      {isUnderpaid ? (
                        <Button asChild size="sm" variant="outline" className="rounded-xl">
                          <Link
                            to="/complaint"
                            search={{
                              platform: job.platform,
                              gigType: job.gig_type,
                              date: job.date,
                              actualFare: String(job.payment),
                              expectedFare: String(job.expected_payment),
                              distance: String(job.distance || ""),
                              hoursWorked: String(job.hours_worked || ""),
                            }}
                          >
                            {t("dash.draftComplaint")}
                          </Link>
                        </Button>
                      ) : null}
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={t("history.editAria")}
                        onClick={() => setEditing({ ...job })}
                        className="rounded-xl text-muted-foreground hover:text-primary"
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={t("history.deleteAria")}
                        onClick={() => handleDelete(job.id)}
                        className="rounded-xl text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>

        <SectionCard title={t("fairness.howTitle")} description={t("fairness.howDesc")}>
          <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-muted-foreground">
            <li>{t("fairness.distanceRule")}</li>
            <li>{t("fairness.hourlyRule")}</li>
            <li>{t("fairness.thresholdRule")}</li>
            <li>{t("fairness.limitsRule")}</li>
          </ul>
        </SectionCard>

        <SectionCard
          title={t("history.benchmarkTitle")}
          description={`${t("bench.disclaimer")} ${t("bench.aggregationNote")}`}
          action={<Users className="size-5 text-primary" />}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">{t("bench.gigType")}</th>
                  <th className="py-2 pr-4">{t("bench.seedBaseline")}</th>
                  <th className="py-2 pr-4">{t("bench.yourAvg")}</th>
                  <th className="py-2">{t("bench.yourSamples")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {benchmarks.map((b) => (
                  <tr key={b.gig_type}>
                    <td className="py-2.5 pr-4 font-medium">{t(`gig.${b.gig_type}`, b.gig_type)}</td>
                    <td className="py-2.5 pr-4 text-muted-foreground">
                      ₹{b.seed_rate}/{b.unit === "per_km" ? "km" : "hr"}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold text-primary">
                      {b.logged_average_rate != null
                        ? `₹${b.logged_average_rate}/${b.unit === "per_km" ? "km" : "hr"}`
                        : t("bench.noSamples")}
                    </td>
                    <td className="py-2.5 text-muted-foreground">{b.sample_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>{t("history.editJob")}</DialogTitle>
          </DialogHeader>
          {editing ? (
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="edPlatform">{t("add.platform")}</Label>
                  <select
                    id="edPlatform"
                    value={editing.platform}
                    onChange={(e) => setEditing({ ...editing, platform: e.target.value })}
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    {platforms.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edGigType">{t("add.gigType")}</Label>
                  <select
                    id="edGigType"
                    value={editing.gig_type}
                    onChange={(e) => setEditing({ ...editing, gig_type: e.target.value })}
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    {workCategories.map((c) => (
                      <option key={c} value={c}>
                        {t(`gig.${c}`, c)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edPay">{t("add.amount")}</Label>
                  <Input
                    id="edPay"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editing.payment}
                    onChange={(e) => setEditing({ ...editing, payment: Number(e.target.value) || 0 })}
                    className="h-10 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edDist">{t("add.distance")}</Label>
                  <Input
                    id="edDist"
                    type="number"
                    step="0.1"
                    min="0"
                    value={editing.distance}
                    onChange={(e) =>
                      setEditing({ ...editing, distance: Number(e.target.value) || 0 })
                    }
                    className="h-10 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edHrs">{t("add.hours")}</Label>
                  <Input
                    id="edHrs"
                    type="number"
                    step="0.25"
                    min="0.25"
                    max="24"
                    value={editing.hours_worked}
                    onChange={(e) =>
                      setEditing({ ...editing, hours_worked: Number(e.target.value) || 0 })
                    }
                    className="h-10 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edDate">{t("add.date")}</Label>
                  <Input
                    id="edDate"
                    type="date"
                    value={editing.date}
                    onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                    className="h-10 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edShift">{t("add.timeOfDay")}</Label>
                  <select
                    id="edShift"
                    value={editing.time_of_day}
                    onChange={(e) =>
                      setEditing({ ...editing, time_of_day: e.target.value as TimeOfDay })
                    }
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    {TIME_OF_DAY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {t(`shift.${opt}`, opt)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edLoc">{t("add.location")}</Label>
                  <Input
                    id="edLoc"
                    value={editing.location}
                    onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                    className="h-10 rounded-xl"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditing(null)}
                  className="rounded-xl"
                >
                  {t("history.cancel")}
                </Button>
                <Button type="submit" disabled={savingEdit} className="rounded-xl">
                  {savingEdit ? t("profile.saving") : t("history.saveChanges")}
                </Button>
              </div>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
