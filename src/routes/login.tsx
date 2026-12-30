import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isFrontendSupabaseConfigured, login } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [{ title: "Sign In — GigShield" }],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const session = await login(email, password);
      toast.success(
        session.provider === "supabase"
          ? "Signed in with Supabase!"
          : "Signed in (local demo mode).",
      );
      navigate({ to: "/" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      heading={t("auth.loginTitle", "Welcome back")}
      subheading={
        isFrontendSupabaseConfigured
          ? t("auth.loginSub", "Sign in to sync your jobs, savings, and safety contacts.")
          : t("auth.loginDemoSub")
      }
      footer={
        <p className="text-center text-sm text-muted-foreground">
          {t("auth.newHere")}{" "}
          <Link to="/signup" className="font-semibold text-primary hover:underline">
            {t("auth.createAccount", "Create an account")}
          </Link>
        </p>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="loginEmail">{t("profile.email", "Email")}</Label>
          <Input
            id="loginEmail"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("auth.emailPlaceholder")}
            className="h-11 rounded-xl"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="loginPassword">{t("auth.password", "Password")}</Label>
          <Input
            id="loginPassword"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("auth.passwordPlaceholder")}
            className="h-11 rounded-xl"
          />
        </div>
        <Button type="submit" disabled={loading} className="h-11 w-full rounded-xl">
          {loading ? t("auth.signingIn") : t("auth.signIn", "Sign In")}
        </Button>
      </form>
    </AuthLayout>
  );
}
