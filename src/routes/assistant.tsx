import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Bot, Mic, MicOff, Send, Volume2 } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/AppShell";
import { SectionCard } from "@/components/common/SectionCard";
import { RichText } from "@/components/common/RichText";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  askAssistant,
  getAssistantWelcome,
  getSuggestedPrompts,
  type ChatMessage,
} from "@/lib/ai";
import { computeStatsLocal, fetchJobs } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [{ title: "AI Assistant — GigShield" }],
  }),
  component: AssistantPage,
});

type SpeechRecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: { 0: { 0: { transcript: string } } } }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function AssistantPage() {
  const { t, language, speechLang } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    { role: "assistant", content: getAssistantWelcome(language) },
  ]);
  const [hasUserSent, setHasUserSent] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [provider, setProvider] = useState<string>("");
  const [workerContext, setWorkerContext] = useState<Record<string, unknown>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(null);
  const reqIdRef = useRef(0);

  // Keep welcome message synchronized with language before conversation starts
  useEffect(() => {
    if (!hasUserSent) {
      setMessages([{ role: "assistant", content: getAssistantWelcome(language) }]);
    }
  }, [language, hasUserSent]);

  useEffect(() => {
    fetchJobs().then(({ jobs }) => {
      const stats = computeStatsLocal(jobs);
      setWorkerContext({
        totalJobs: stats.totalJobs,
        totalEarnings: stats.totalEarnings,
        underpaidJobs: stats.underpaidJobs,
        avgHourlyRate: stats.avgHourlyRate,
        totalShortfall: stats.totalShortfall,
      });
    });
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;

    const myId = ++reqIdRef.current;
    setHasUserSent(true);
    setInput("");
    const nextHistory = [...messages, { role: "user" as const, content }];
    setMessages(nextHistory);
    setLoading(true);
    try {
      const res = await askAssistant(content, messages, workerContext, language);
      if (myId !== reqIdRef.current) return;
      setProvider(res.provider);
      setMessages([...nextHistory, { role: "assistant", content: res.reply }]);
    } catch {
      if (myId === reqIdRef.current) {
        toast.error(t("assistant.fallbackBadge"));
      }
    } finally {
      if (myId === reqIdRef.current) setLoading(false);
    }
  };

  const toggleVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      toast.error(t("assistant.voiceUnsupported"));
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = speechLang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
      };
      recognition.onerror = (ev) => {
        setListening(false);
        if (ev?.error === "not-allowed" || ev?.error === "service-not-allowed") {
          toast.error(t("assistant.voiceDenied"));
        } else {
          toast.error(t("assistant.voiceError"));
        }
      };
      recognition.onend = () => {
        setListening(false);
      };
      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      toast.error(t("assistant.voiceUnsupported"));
    }
  };

  const speakText = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.error(t("assistant.ttsUnsupported"));
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = speechLang;
    window.speechSynthesis.speak(utter);
  };

  const prompts = getSuggestedPrompts(language);

  return (
    <AppShell title={t("assistant.title")} subtitle={t("assistant.subtitle")}>
      <div className="space-y-4">
        <p className="rounded-2xl border border-border bg-secondary/70 px-4 py-2 text-xs text-muted-foreground">
          {t("assistant.limits")}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {prompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendMessage(prompt)}
              className="rounded-full border border-border bg-card px-3.5 py-1.5 text-left text-xs font-medium text-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-primary-soft focus-visible:ring-2 focus-visible:ring-ring"
            >
              {prompt}
            </button>
          ))}
          {provider ? (
            <Badge
              variant={provider === "groq" ? "secondary" : "outline"}
              className="rounded-full text-[11px] sm:ml-auto"
            >
              {provider === "groq" ? t("assistant.liveAiBadge") : t("assistant.fallbackBadge")}
            </Badge>
          ) : null}
        </div>

        <SectionCard className="p-3 sm:p-4">
          <div
            ref={scrollRef}
            aria-live="polite"
            className="max-h-[460px] min-h-[300px] space-y-3 overflow-y-auto pr-1"
          >
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[85%] ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-secondary text-foreground"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold text-primary">
                      <span className="flex items-center gap-1">
                        <Bot className="size-3.5" /> GigShield
                      </span>
                      <button
                        type="button"
                        onClick={() => speakText(m.content)}
                        aria-label={t("assistant.readAloudAria")}
                        className="rounded-full p-1 text-muted-foreground hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Volume2 className="size-3.5" />
                      </button>
                    </div>
                  ) : null}
                  {m.role === "assistant" ? (
                    <RichText text={m.content} compact />
                  ) : (
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  )}
                </div>
              </div>
            ))}
            {loading ? (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-border bg-secondary px-4 py-3 text-sm text-muted-foreground">
                  {t("assistant.thinking")}
                </div>
              </div>
            ) : null}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="mt-4 flex items-center gap-2 border-t border-border pt-3"
          >
            <Button
              type="button"
              variant={listening ? "destructive" : "outline"}
              size="icon"
              onClick={toggleVoice}
              aria-label={t("assistant.voiceAria")}
              aria-pressed={listening}
              className="h-11 w-11 shrink-0 rounded-xl"
            >
              {listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
            </Button>
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? t("assistant.listening") : t("assistant.placeholder")}
              className="h-11 min-w-0 flex-1 rounded-xl"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={t("common.sendAria")}
              className="h-11 shrink-0 rounded-xl px-4"
            >
              <Send className="size-4" />
            </Button>
          </form>
          <p className="mt-2 text-[11px] text-muted-foreground">{t("assistant.voiceNote")}</p>
        </SectionCard>
      </div>
    </AppShell>
  );
}
