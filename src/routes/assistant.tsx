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
import { askAssistant, suggestedPrompts, type ChatMessage } from "@/lib/ai";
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
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function AssistantPage() {
  const { t, language, speechLang } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hi! I'm your GigShield AI companion. Ask me if a fare was fair, what your rights are, how to file a complaint, or tap the mic button to speak in your language.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [provider, setProvider] = useState<string>("");
  const [workerContext, setWorkerContext] = useState<Record<string, unknown>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(null);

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

    setInput("");
    const nextHistory = [...messages, { role: "user" as const, content }];
    setMessages(nextHistory);
    setLoading(true);
    try {
      const res = await askAssistant(content, messages, workerContext, language);
      setProvider(res.provider);
      setMessages([...nextHistory, { role: "assistant", content: res.reply }]);
    } catch {
      toast.error("Unable to get a response right now.");
    } finally {
      setLoading(false);
    }
  };

  const toggleVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      toast.error("Voice input isn't supported in this browser. Try Chrome or Edge.");
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new Ctor();
    recognition.lang = speechLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      toast.success(`Heard: "${transcript}"`);
    };
    recognition.onerror = () => {
      setListening(false);
      toast.error("Couldn't hear speech — check microphone permissions.");
    };
    recognition.onend = () => {
      setListening(false);
    };
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const speakText = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.error("Text-to-speech isn't supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = speechLang;
    window.speechSynthesis.speak(utter);
  };

  return (
    <AppShell
      title={t("assistant.title")}
      subtitle={t("assistant.subtitle")}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {suggestedPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendMessage(prompt)}
              className="rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-primary-soft"
            >
              {prompt}
            </button>
          ))}
          {provider ? (
            <Badge variant="secondary" className="ml-auto rounded-full text-[11px]">
              {provider === "groq" ? "Groq AI (live)" : "Offline demo fallback"}
            </Badge>
          ) : null}
        </div>

        <SectionCard className="p-3 sm:p-4">
          <div ref={scrollRef} className="max-h-[460px] min-h-[320px] space-y-3 overflow-y-auto pr-1">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-secondary text-foreground"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold text-primary">
                      <span className="flex items-center gap-1">
                        <Bot className="size-3.5" /> GigShield AI
                      </span>
                      <button
                        type="button"
                        onClick={() => speakText(m.content)}
                        aria-label="Read aloud"
                        className="rounded-full p-1 text-muted-foreground hover:bg-background hover:text-foreground"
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
                  Thinking...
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
              aria-label="Voice input"
              className="h-11 w-11 shrink-0 rounded-xl"
            >
              {listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
            </Button>
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? "Listening..." : "Ask about fares, rights, complaints, or tap mic..."}
              className="h-11 rounded-xl"
            />
            <Button type="submit" disabled={loading || !input.trim()} className="h-11 rounded-xl px-4">
              <Send className="size-4" />
            </Button>
          </form>
        </SectionCard>
      </div>
    </AppShell>
  );
}
