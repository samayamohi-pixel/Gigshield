import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Server, ShieldCheck, Sparkles, Database } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/AppShell";
import { SectionCard } from "@/components/common/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { checkBackendHealth, fetchProfile, resetDemoData, saveProfile } from "@/lib/api";
import { LANGUAGES, useLanguage, type LanguageCode } from "@/lib/i18n";
import { user as defaultProfile, type WorkerProfile } from "@/lib/mock-data";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [{ title: "Profile — GigShield" }],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { t, language, setLanguage } = useLanguage();
  const [profile, setProfile] = useState<WorkerProfile>(defaultProfile);
  const [health, setHealth] = useState({
    online: false,
    groqConfigured: false,
    supabaseConfigured: false,
    twilioConfigured: false,
    storage: "checking...",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchProfile().then(setProfile);
    checkBackendHealth().then(setHealth);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await saveProfile({ ...profile, preferred_language: language });
      setProfile(updated);
      toast.success("Profile & trusted contact saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title={t("profile.title")} subtitle={t("profile.subtitle")}>
      <div className="space-y-6">
        <SectionCard title={t("profile.workerDetails")}>
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="pName">{t("profile.fullName")}</Label>
                <Input
                  id="pName"
                  value={profile.full_name}
                  onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pPhone">{t("profile.phone")}</Label>
                <Input
                  id="pPhone"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pEmail">{t("profile.email")}</Label>
                <Input
                  id="pEmail"
                  type="email"
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pCity">{t("profile.city")}</Label>
                <Input
                  id="pCity"
                  value={profile.city}
                  onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pLang">{t("profile.language")}</Label>
                <select
                  id="pLang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                  className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold">
                <ShieldCheck className="size-4 text-primary" /> {t("profile.trustedTitle")}
              </h3>
              <p className="mb-3 text-xs text-muted-foreground">{t("profile.trustedWarn")}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="tcName">{t("profile.contactName")}</Label>
                  <Input
                    id="tcName"
                    value={profile.trusted_contact_name}
                    onChange={(e) =>
                      setProfile({ ...profile, trusted_contact_name: e.target.value })
                    }
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tcPhone">{t("profile.contactPhone")}</Label>
                  <Input
                    id="tcPhone"
                    value={profile.trusted_contact_phone}
                    onChange={(e) =>
                      setProfile({ ...profile, trusted_contact_phone: e.target.value })
                    }
                    className="h-11 rounded-xl"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={saving} className="h-11 rounded-xl px-6">
                {saving ? t("profile.saving") : t("profile.save")}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  resetDemoData();
                  fetchProfile().then(setProfile);
                  toast.success(t("profile.resetDone"));
                }}
                className="h-11 rounded-xl px-5"
              >
                {t("profile.resetDemo")}
              </Button>
            </div>
          </form>
        </SectionCard>

        <SectionCard title={t("profile.status")} description={t("profile.statusDesc")}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center justify-between rounded-2xl bg-secondary p-3.5">
              <span className="flex items-center gap-2 text-sm font-medium">
                <Server className="size-4 text-primary" /> Backend API
              </span>
              <Badge variant={health.online ? "secondary" : "outline"} className="rounded-full">
                {health.online ? "Online" : "Local Demo"}
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-secondary p-3.5">
              <span className="flex items-center gap-2 text-sm font-medium">
                <Sparkles className="size-4 text-primary" /> Groq AI
              </span>
              <Badge
                variant={health.groqConfigured ? "secondary" : "outline"}
                className="rounded-full"
              >
                {health.groqConfigured ? "Connected" : "Fallback"}
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-secondary p-3.5">
              <span className="flex items-center gap-2 text-sm font-medium">
                <Database className="size-4 text-primary" /> Storage
              </span>
              <Badge
                variant={health.supabaseConfigured ? "secondary" : "outline"}
                className="rounded-full"
              >
                {health.supabaseConfigured ? "Supabase" : "Demo Store"}
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-secondary p-3.5">
              <span className="flex items-center gap-2 text-sm font-medium">
                <ShieldCheck className="size-4 text-primary" /> Twilio SMS
              </span>
              <Badge
                variant={health.twilioConfigured ? "secondary" : "outline"}
                className="rounded-full"
              >
                {health.twilioConfigured ? "Active" : "WA/SMS Link"}
              </Badge>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title={t("profile.storageTitle")}
          description={t("profile.storageDesc")}
        >
          <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-muted-foreground">
            <li>
              <strong>Demo mode storage:</strong> Without Supabase credentials, jobs, savings goals,
              profile details, language preference, and tracked complaint drafts are stored locally
              in this browser’s <code>localStorage</code> (<code>gigshield_jobs_v1</code>,{" "}
              <code>gigshield_savings_v1</code>, <code>gigshield_profile_v1</code>,{" "}
              <code>gigshield_complaints_v1</code>, <code>gigshield_lang</code>).
            </li>
            <li>
              <strong>Persistence limits:</strong> Browser demo data is not synced across devices or
              backed up to a real account, and clears if you clear site data. Seeded entries are
              clearly labeled <strong>Sample</strong>.
            </li>
            <li>
              <strong>OCR privacy:</strong> Screenshot scanning runs locally inside your browser
              using Tesseract.js; uploaded screenshots are not sent to a server.
            </li>
            <li>
              <strong>Safety & complaints:</strong> Alert and complaint drafts are never sent
              automatically. API keys remain server-side only.
            </li>
          </ul>
        </SectionCard>
      </div>
    </AppShell>
  );
}
