import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isFrontendSupabaseConfigured, signUp } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [{ title: "Create Account — GigShield" }],
  }),
  component: SignUpPage,
});

function SignUpPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const session = await signUp(name, email, password);
      toast.success(
        session.provider === "supabase"
          ? "Account created! Check your email if verification is enabled."
          : "Account created (local demo mode).",
      );
      navigate({ to: "/" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign up failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      heading={t("auth.signupTitle", "Create your GigShield account")}
      subheading={
        isFrontendSupabaseConfigured
          ? t("auth.signupSub", "Track fair pay, check route safety, and protect your earnings.")
          : "Demo mode active — create a local session or add Supabase env vars for live auth."
      }
      footer={
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            {t("auth.signIn", "Sign In")}
          </Link>
        </p>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="suName">{t("profile.fullName", "Full Name")}</Label>
          <Input
            id="suName"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ravi Kumar"
            className="h-11 rounded-xl"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="suEmail">{t("profile.email", "Email")}</Label>
          <Input
            id="suEmail"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ravi@example.com"
            className="h-11 rounded-xl"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="suPassword">{t("auth.password", "Password")}</Label>
          <Input
            id="suPassword"
            type="password"
            minLength={6}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="h-11 rounded-xl"
          />
        </div>
        <Button type="submit" disabled={loading} className="h-11 w-full rounded-xl">
          {loading ? "Creating account..." : t("auth.createAccount", "Create Account")}
        </Button>
      </form>
    </AuthLayout>
  );
}
