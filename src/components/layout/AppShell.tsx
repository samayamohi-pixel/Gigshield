import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, Globe, ShieldCheck, AlertTriangle, HeartPulse, LogIn, LogOut, ShieldAlert } from "lucide-react";
import { getActiveSession, logout, type AuthSession } from "@/lib/auth";
import { useEffect, useState, type ReactNode } from "react";
import { motion } from "framer-motion";

import { navItems, mobileNavItems } from "./nav-items";
import { cn } from "@/lib/utils";
import { user as defaultUser, type WorkerProfile } from "@/lib/mock-data";
import { LANGUAGES, useLanguage, type LanguageCode } from "@/lib/i18n";
import { computeDailyFatigueLocal, fetchJobs, fetchProfile } from "@/lib/api";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const NAV_KEY_MAP: Record<string, string> = {
  "/": "nav.dashboard",
  "/add-work": "nav.addWork",
  "/history": "nav.history",
  "/assistant": "nav.assistant",
  "/savings": "nav.savings",
  "/complaint": "nav.complaint",
  "/unsafe-report": "nav.unsafe",
  "/weekly-summary": "nav.weekly",
  "/profile": "nav.profile",
};

export function AppShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { language, setLanguage, t } = useLanguage();
  const [profile, setProfile] = useState<WorkerProfile>(defaultUser);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [alerts, setAlerts] = useState<{ title: string; body: string; tone: "warn" | "fatigue" }[]>([]);

  useEffect(() => {
    let active = true;
    getActiveSession().then((s) => {
      if (active) setSession(s);
    });
    fetchProfile().then((p) => {
      if (active) setProfile(p);
    });
    fetchJobs().then(({ jobs }) => {
      if (!active) return;
      const items: { title: string; body: string; tone: "warn" | "fatigue" }[] = [];
      const underpaid = jobs.filter((j) => j.status === "Possible Underpayment");
      if (underpaid.length > 0) {
        items.push({
          title: t("nav.flaggedAlertTitle").replace("{count}", String(underpaid.length)),
          body: t("nav.flaggedAlertBody"),
          tone: "warn",
        });
      }
      const fatigue = computeDailyFatigueLocal(jobs);
      if (fatigue.level === "high") {
        const msg =
          fatigue.hoursWorked > fatigue.limitHours
            ? t("fatigue.high")
                .replace("{date}", fatigue.date)
                .replace("{hours}", String(fatigue.hoursWorked))
                .replace("{limit}", String(fatigue.limitHours))
            : t("fatigue.streak").replace("{days}", String(fatigue.streakDays));
        items.push({ title: t("nav.fatigueAlertTitle"), body: msg, tone: "fatigue" });
      } else if (fatigue.level === "moderate") {
        items.push({
          title: t("nav.shiftCheckinTitle"),
          body: t("fatigue.moderate")
            .replace("{date}", fatigue.date)
            .replace("{hours}", String(fatigue.hoursWorked)),
          tone: "fatigue",
        });
      }
      setAlerts(items);
    });
    return () => {
      active = false;
    };
  }, [pathname, t]);

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-sidebar lg:flex">
        <div className="flex items-center gap-2.5 px-6 py-6">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <ShieldCheck className="size-5" />
          </span>
          <div>
            <span className="block text-lg leading-none font-bold tracking-tight">GigShield</span>
            <span className="text-[11px] text-muted-foreground">{t("app.tagline")}</span>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3 pb-6">
          {navItems.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <item.icon className="size-[18px]" />
                {t(NAV_KEY_MAP[item.to] ?? "", item.label)}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-2 border-t border-border px-5 py-4">
          <div>
            <p className="text-sm font-semibold">
              {session ? session.name || session.email : `${profile.full_name} (Demo)`}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {session ? session.email : t("nav.demoRole")}
            </p>
          </div>
          {session ? (
            <button
              type="button"
              onClick={async () => {
                await logout();
                setSession(null);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <LogOut className="size-3.5" /> {t("auth.signOut", "Sign Out")}
            </button>
          ) : (
            <Link
              to="/login"
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary-soft"
            >
              <LogIn className="size-3.5" /> {t("auth.signIn", "Sign In")}
            </Link>
          )}
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-3 sm:flex-nowrap sm:gap-3 sm:px-8 sm:py-4">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground sm:size-9 lg:hidden">
                <ShieldCheck className="size-4 sm:size-5" />
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold tracking-tight sm:text-xl">{title}</h1>
                {subtitle ? (
                  <p className="line-clamp-2 text-[11px] text-muted-foreground sm:truncate sm:text-sm">
                    {subtitle}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <label className="relative flex items-center">
                <Globe className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground sm:size-4" />
                <select
                  aria-label={t("nav.languageAria")}
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                  className="h-9 max-w-[110px] cursor-pointer rounded-full border border-border bg-card pr-2 pl-7 text-xs font-medium text-foreground shadow-card outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring sm:max-w-none sm:pr-3 sm:pl-8"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </label>

              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label={t("nav.notificationsAria")}
                    className="relative flex size-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-card transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Bell className="size-[17px]" />
                    {alerts.length > 0 ? (
                      <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-warning" />
                    ) : null}
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-[calc(100vw-2rem)] max-w-80 rounded-2xl p-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("nav.smartAlerts")}
                  </p>
                  {alerts.length === 0 ? (
                    <p className="py-3 text-sm text-muted-foreground">{t("nav.allClear")}</p>
                  ) : (
                    <div className="space-y-2">
                      {alerts.map((a, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2.5 rounded-xl bg-secondary p-2.5"
                        >
                          {a.tone === "warn" ? (
                            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
                          ) : (
                            <HeartPulse className="mt-0.5 size-4 shrink-0 text-primary" />
                          )}
                          <div>
                            <p className="text-xs font-semibold">{a.title}</p>
                            <p className="text-xs text-muted-foreground">{a.body}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </header>

        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="mx-auto max-w-5xl overflow-x-hidden px-3 pt-4 pb-32 sm:px-8 sm:pt-6 lg:pb-12"
        >
          {!session || session.provider === "local-demo" ? (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-warning/30 bg-warning-soft/70 px-4 py-2 text-xs text-foreground">
              <span>{t("common.demoBanner")}</span>
              <Link to="/login" className="font-semibold text-primary hover:underline">
                {t("auth.signIn")}
              </Link>
            </div>
          ) : null}
          {children}
        </motion.main>
      </div>

      {/* Floating 1-tap SOS trigger available on every screen */}
      {pathname !== "/unsafe-report" ? (
        <Link
          to="/unsafe-report"
          aria-label={t("nav.sosAria")}
          className="fixed right-3 bottom-20 z-40 flex items-center gap-1.5 rounded-full bg-destructive px-3.5 py-2.5 text-xs font-bold text-destructive-foreground shadow-lg transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive sm:right-4 sm:bottom-24 sm:px-4 sm:py-3 sm:text-sm lg:right-6 lg:bottom-6"
        >
          <ShieldAlert className="size-4" />
          <span>SOS</span>
        </Link>
      ) : null}

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-md items-stretch justify-between px-2 py-2">
          {mobileNavItems.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <item.icon className="size-5" />
                <span className="truncate">{t(NAV_KEY_MAP[item.to] ?? "", item.label)}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
