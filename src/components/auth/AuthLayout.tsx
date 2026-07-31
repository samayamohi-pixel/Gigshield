import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

export function AuthLayout({
  heading,
  subheading,
  children,
  footer,
}: {
  heading: string;
  subheading: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-border bg-card shadow-card md:grid-cols-2">
        <div className="hidden flex-col justify-center gap-4 bg-primary-soft p-10 md:flex">
          <div className="flex items-center gap-2">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <ShieldCheck className="size-5" />
            </span>
            <span className="text-2xl font-bold tracking-tight">GigShield</span>
          </div>
          <p className="text-lg font-semibold text-foreground">
            Your Safety. Your Earnings. Our Priority.
          </p>
          <p className="text-sm text-muted-foreground">
            Track every job, understand your pay, save towards your goals and stay safe — all in
            one simple app built for gig workers.
          </p>
        </div>
        <div className="p-7 sm:p-10">
          <h1 className="text-2xl font-bold tracking-tight">{heading}</h1>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">{subheading}</p>
          {children}
          <div className="mt-6">{footer}</div>
        </div>
      </div>
    </div>
  );
}