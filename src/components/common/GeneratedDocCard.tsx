import { Copy, Download, FileText } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";

export function GeneratedDocCard({
  title,
  content,
  filename,
  badge,
  actions,
}: {
  title: string;
  content: string;
  filename: string;
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  const { t } = useLanguage();
  const copy = async () => {
    await navigator.clipboard.writeText(content);
    toast.success(t("common.copied"));
  };

  const download = () => {
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Download started");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <FileText className="size-[18px]" />
          </span>
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        </div>
        {badge}
      </div>
      <pre className="mt-4 max-h-[420px] overflow-auto rounded-2xl bg-secondary p-4 font-sans text-sm leading-relaxed whitespace-pre-wrap text-foreground">
        {content}
      </pre>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button onClick={copy} variant="outline" className="h-11 flex-1 rounded-xl sm:flex-none">
          <Copy className="size-4" /> {t("common.copy")}
        </Button>
        <Button onClick={download} className="h-11 flex-1 rounded-xl sm:flex-none">
          <Download className="size-4" /> {t("common.download")}
        </Button>
        {actions}
      </div>
    </motion.div>
  );
}