import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/AppShell";
import { SectionCard } from "@/components/common/SectionCard";
import { GeneratedDocCard } from "@/components/common/GeneratedDocCard";
import { Button } from "@/components/ui/button";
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
import { fetchProfile } from "@/lib/api";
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

function ComplaintPage() {
  const search = Route.useSearch();
  const { language } = useLanguage();

  const [platform, setPlatform] = useState(search.platform || "Swiggy");
  const [gigType, setGigType] = useState(search.gigType || "Food Delivery");
  const [type, setType] = useState("Payment Issue");
  const [date, setDate] = useState(search.date || new Date().toISOString().slice(0, 10));
  const [actualFare, setActualFare] = useState(search.actualFare || "");
  const [expectedFare, setExpectedFare] = useState(search.expectedFare || "");
  const [distance, setDistance] = useState(search.distance || "");
  const [hoursWorked, setHoursWorked] = useState(search.hoursWorked || "");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [workerName, setWorkerName] = useState("Ravi Kumar");
  const [draft, setDraft] = useState("");
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchProfile().then((p) => {
      if (p.full_name) setWorkerName(p.full_name);
    });
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const text = await generateComplaint({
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
      setDraft(text);
      toast.success("Complaint draft ready to copy or download.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <AppShell
      title="Complaint Generator"
      subtitle="Generate a formal, copy-paste-ready dispute message with 48-hour escalation guidance."
    >
      <div className="space-y-6">
        <SectionCard title="Complaint Details">
          <form onSubmit={handleGenerate} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Platform</Label>
                <Select value={platform} onValueChange={setPlatform}>
                  <SelectTrigger className="h-11 rounded-xl">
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
                <Label>Gig Type</Label>
                <Select value={gigType} onValueChange={setGigType}>
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {workCategories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Issue Type</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {complaintTypes.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="cDate">Job Date</Label>
                <Input
                  id="cDate"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cActual">Actual Payout (₹)</Label>
                <Input
                  id="cActual"
                  type="number"
                  value={actualFare}
                  onChange={(e) => setActualFare(e.target.value)}
                  placeholder="145"
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cExpected">Expected Fair Payout (₹)</Label>
                <Input
                  id="cExpected"
                  type="number"
                  value={expectedFare}
                  onChange={(e) => setExpectedFare(e.target.value)}
                  placeholder="194"
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cDist">Distance (km, optional)</Label>
                <Input
                  id="cDist"
                  type="number"
                  value={distance}
                  onChange={(e) => setDistance(e.target.value)}
                  placeholder="22"
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cHrs">Hours Worked (optional)</Label>
                <Input
                  id="cHrs"
                  type="number"
                  step="0.5"
                  value={hoursWorked}
                  onChange={(e) => setHoursWorked(e.target.value)}
                  placeholder="4"
                  className="h-11 rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="cDesc">Extra Context (optional)</Label>
              <Textarea
                id="cDesc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe missing surge bonus, deduction reason, or trip ID..."
                className="rounded-2xl"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cNotes">Additional Notes (optional)</Label>
              <Input
                id="cNotes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Screenshot attached / ticket #1234"
                className="h-11 rounded-xl"
              />
            </div>

            <Button type="submit" disabled={generating} className="h-12 w-full rounded-xl">
              {generating ? "Drafting complaint..." : "Generate AI Complaint Draft"}
            </Button>
          </form>
        </SectionCard>

        {draft ? (
          <GeneratedDocCard
            title="Ready-to-Send Complaint"
            content={draft}
            filename={`gigshield-complaint-${platform.toLowerCase()}.txt`}
          />
        ) : null}
      </div>
    </AppShell>
  );
}
