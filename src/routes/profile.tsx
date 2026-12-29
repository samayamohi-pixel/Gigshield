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
import { checkBackendHealth, fetchProfile, saveProfile } from "@/lib/api";
import { LANGUAGES, useLanguage, type LanguageCode } from "@/lib/i18n";
import { user as defaultProfile, type WorkerProfile } from "@/lib/mock-data";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [{ title: "Profile — GigShield" }],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { language, setLanguage } = useLanguage();
  const [profile, setProfile] = useState<WorkerProfile>(defaultProfile);
  const [health, setHealth] = useState({
    online: false,
    groqConfigured: false,
    supabaseConfigured: false,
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
    <AppShell
      title="Profile & Safety Contacts"
      subtitle="Manage your worker details, language, and trusted contact for emergencies."
    >
      <div className="space-y-6">
        <SectionCard title="Worker Details">
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="pName">Full Name</Label>
                <Input
                  id="pName"
                  value={profile.full_name}
                  onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pPhone">Phone</Label>
                <Input
                  id="pPhone"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pEmail">Email</Label>
                <Input
                  id="pEmail"
                  type="email"
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pCity">City</Label>
                <Input
                  id="pCity"
                  value={profile.city}
                  onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pLang">Preferred Language</Label>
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
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <ShieldCheck className="size-4 text-primary" /> Trusted Contact (used by "I Feel Unsafe")
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="tcName">Contact Name</Label>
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
                  <Label htmlFor="tcPhone">Contact Phone (WhatsApp / SMS)</Label>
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

            <Button type="submit" disabled={saving} className="h-11 rounded-xl px-6">
              {saving ? "Saving..." : "Save Profile"}
            </Button>
          </form>
        </SectionCard>

        <SectionCard title="System Status" description="Live integration diagnostics">
          <div className="grid gap-3 sm:grid-cols-3">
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
          </div>
        </SectionCard>
      </div>
    </AppShell>
  );
}
