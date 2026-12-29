import { Copy, Download, FileText } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";

import { Button } from "@/components/ui/button";

export function GeneratedDocCard({
  title,
  content,
  filename,
  actions,
}: {
  title: string;
  content: string;
  filename: string;
  actions?: ReactNode;
}) {
  const copy = async () => {
    await navigator.clipboard.writeText(content);
    toast.success("Copied to clipboard");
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
      <div className="flex items-center gap-2">
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <FileText className="size-[18px]" />
        </span>
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      </div>
      <pre className="mt-4 max-h-[420px] overflow-auto rounded-2xl bg-secondary p-4 font-sans text-sm leading-relaxed whitespace-pre-wrap text-foreground">
        {content}
      </pre>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button onClick={copy} variant="outline" className="h-11 flex-1 rounded-xl sm:flex-none">
          <Copy className="size-4" /> Copy
        </Button>
        <Button onClick={download} className="h-11 flex-1 rounded-xl sm:flex-none">
          <Download className="size-4" /> Download
        </Button>
        {actions}
      </div>
    </motion.div>
  );
}