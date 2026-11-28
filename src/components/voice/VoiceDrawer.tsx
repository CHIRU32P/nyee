"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  HelpCircle,
  IndianRupee,
  Mic,
  MicOff,
  Package,
  PackagePlus,
  Receipt,
  Scissors,
  Send,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  GlassButton,
  GlassCard,
  GlassInput,
  SpringPressable,
} from "@/components/ui/";
import { ConfirmationCard } from "@/components/voice/ConfirmationCard";
import { WaveformVisualizer } from "@/components/voice/WaveformVisualizer";
import {
  useNyeeStore,
  type VoiceDataCard,
  type VoiceLanguage,
} from "@/lib/store";
import { parseVoiceIntent, type VoiceIntentType } from "@/lib/voice/intents";
import {
  cancelVoiceAction,
  confirmVoiceAction,
  executeVoiceIntentAsync,
  undoVoiceActionAsync,
  type ConfirmationCardData,
  type UndoActionData,
} from "@/lib/voice/executor";
import {
  getSpeechCapabilities,
  speakText,
  startListening,
  stopListening,
  stopSpeaking,
} from "@/lib/voice/speech";

const SAMPLE_COMMANDS = [
  "How many blue M shirts are left?",
  "Uppada sarees stock entha undi?",
  "What are today's total sales and profit?",
  "Add 10 pieces of Raymond Blue Shirt size L",
  "Create a bill for 2 Cotton Kurtis size M for Ramesh",
  "Add ₹350 expense for shop electricity",
];

function getIntentIcon(intent: VoiceIntentType) {
  switch (intent) {
    case "get_stock":
      return <Package className="h-3.5 w-3.5" />;
    case "add_stock":
      return <PackagePlus className="h-3.5 w-3.5" />;
    case "get_daily_sales":
      return <BarChart3 className="h-3.5 w-3.5" />;
    case "get_best_sellers":
      return <TrendingUp className="h-3.5 w-3.5" />;
    case "get_low_stock":
      return <ClipboardList className="h-3.5 w-3.5" />;
    case "create_bill":
      return <Receipt className="h-3.5 w-3.5" />;
    case "get_pending_udhar":
      return <CreditCard className="h-3.5 w-3.5" />;
    case "record_expense":
      return <IndianRupee className="h-3.5 w-3.5" />;
    case "get_tailoring_status":
      return <Scissors className="h-3.5 w-3.5" />;
    case "record_udhar_payment":
      return <CheckCircle2 className="h-3.5 w-3.5" />;
    case "create_purchase_order":
      return <ShoppingCart className="h-3.5 w-3.5" />;
    default:
      return <HelpCircle className="h-3.5 w-3.5" />;
  }
}

function getBadgeToneClasses(tone: VoiceDataCard["badgeTone"]) {
  switch (tone) {
    case "green":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/30";
    case "amber":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/30";
    case "rose":
      return "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/30";
    case "blue":
      return "bg-[#007AFF]/15 text-[#007AFF] dark:text-sky-300 border-[#007AFF]/30";
    default:
      return "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-400/30";
  }
}

export function VoiceDrawer() {
  const voiceDrawerOpen = useNyeeStore((s) => s.voiceDrawerOpen);
  const voiceStatus = useNyeeStore((s) => s.voiceStatus);
  const voiceLanguage = useNyeeStore((s) => s.voiceLanguage);
  const voiceHistory = useNyeeStore((s) => s.voiceHistory);
  const setVoiceDrawerOpen = useNyeeStore((s) => s.setVoiceDrawerOpen);
  const setVoiceStatus = useNyeeStore((s) => s.setVoiceStatus);
  const setVoiceLanguage = useNyeeStore((s) => s.setVoiceLanguage);
  const addVoiceInteraction = useNyeeStore((s) => s.addVoiceInteraction);
  const updateLatestVoiceInteractionStatus = useNyeeStore(
    (s) => s.updateLatestVoiceInteractionStatus
  );

  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [textInput, setTextInput] = useState("");
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [speechSupported] = useState(() => getSpeechCapabilities().recognitionSupported);

  const [activeIntent, setActiveIntent] = useState<{
    intent: VoiceIntentType;
    label: string;
    confidence: number;
  } | null>(null);
  const [responseText, setResponseText] = useState<string>(
    "Ask me about stock, today's sales, pending udhar, tailoring jobs, or say a command to create a bill."
  );
  const [dataCards, setDataCards] = useState<VoiceDataCard[]>([]);
  const [pendingConfirmation, setPendingConfirmation] =
    useState<ConfirmationCardData | null>(null);
  const [undoAction, setUndoAction] = useState<UndoActionData | null>(null);
  const [activeInteractionId, setActiveInteractionId] = useState<string | null>(
    null
  );

  const lastFinalTranscriptRef = useRef<string>("");

  const processCommand = useCallback(
    async (rawText: string, source: "voice" | "text") => {
      const cleaned = rawText.trim();
      if (!cleaned) return;

      setSpeechError(null);
      setUndoAction(null);
      setTranscript(cleaned);
      setInterimTranscript("");
      lastFinalTranscriptRef.current = cleaned;
      setVoiceStatus("processing");

      let parsed = parseVoiceIntent(cleaned);
      const stateSnapshot = useNyeeStore.getState();

      try {
        const res = await fetch("/api/voice/command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transcript: cleaned,
            language: voiceLanguage,
            shopContext: {
              productNames: stateSnapshot.products.list.map((p) => p.name),
              customerNames: stateSnapshot.customers.list.map((c) => c.name),
            },
          }),
        });
        if (res.ok) {
          const apiData = (await res.json()) as {
            parsed?: typeof parsed;
          };
          if (apiData.parsed && apiData.parsed.intent !== "unknown") {
            parsed = apiData.parsed;
          }
        }
      } catch {
        // Local parser & store executor remain authoritative offline fallback
      }

      setActiveIntent({
        intent: parsed.intent,
        label: parsed.label,
        confidence: parsed.confidence,
      });

      setVoiceStatus("executing");
      const result = await executeVoiceIntentAsync(parsed, voiceLanguage, source);
      const interactionId = `vx-${Date.now()}`;

      setResponseText(result.responseText);
      setDataCards(result.dataCards);
      setPendingConfirmation(result.confirmationData ?? null);
      setUndoAction(result.undoData ?? null);
      setActiveInteractionId(interactionId);

      addVoiceInteraction({
        id: interactionId,
        transcript: cleaned,
        language: voiceLanguage,
        intent: result.intent,
        intentLabel: result.intentLabel,
        responseText: result.responseText,
        requiresConfirmation: result.requiresConfirmation,
        status: result.status,
        dataCards: result.dataCards,
        timestamp: new Date().toISOString(),
      });

      if (result.status === "error") {
        setVoiceStatus("error");
      } else if (ttsEnabled && result.speechText) {
        setVoiceStatus("speaking");
        const started = speakText(result.speechText, {
          language: voiceLanguage,
          onEnd: () => {
            setVoiceStatus("completed");
            setTimeout(() => {
              if (useNyeeStore.getState().voiceStatus === "completed") {
                setVoiceStatus("idle");
              }
            }, 1500);
          },
          onError: () => setVoiceStatus("idle"),
        });
        if (!started) {
          setVoiceStatus("completed");
          setTimeout(() => {
            if (useNyeeStore.getState().voiceStatus === "completed") {
              setVoiceStatus("idle");
            }
          }, 1500);
        }
      } else {
        setVoiceStatus("completed");
        setTimeout(() => {
          if (useNyeeStore.getState().voiceStatus === "completed") {
            setVoiceStatus("idle");
          }
        }, 1500);
      }
    },
    [addVoiceInteraction, setVoiceStatus, ttsEnabled, voiceLanguage]
  );

  const handleToggleListening = useCallback(() => {
    if (voiceStatus === "listening") {
      stopListening();
      setVoiceStatus("idle");
      return;
    }

    stopSpeaking();
    setSpeechError(null);
    setInterimTranscript("");

    const { started } = startListening({
      language: voiceLanguage,
      continuous: false,
      interimResults: true,
      onStart: () => {
        setVoiceStatus("listening");
      },
      onResult: (text, isFinal) => {
        if (isFinal) {
          setInterimTranscript("");
          void processCommand(text, "voice");
        } else {
          setInterimTranscript(text);
        }
      },
      onError: (message) => {
        setSpeechError(message);
        setVoiceStatus("idle");
      },
      onEnd: () => {
        if (useNyeeStore.getState().voiceStatus === "listening") {
          setVoiceStatus("idle");
        }
      },
    });

    if (!started) {
      setVoiceStatus("idle");
    }
  }, [processCommand, setVoiceStatus, voiceLanguage, voiceStatus]);

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    const cmd = textInput.trim();
    setTextInput("");
    void processCommand(cmd, "text");
  };

  const handleConfirm = () => {
    if (!pendingConfirmation) return;
    const res = confirmVoiceAction(
      pendingConfirmation,
      lastFinalTranscriptRef.current || pendingConfirmation.summary,
      voiceLanguage,
      "voice"
    );
    setPendingConfirmation(null);
    setResponseText(res.responseText);
    setDataCards(res.dataCards);
    if (activeInteractionId) {
      updateLatestVoiceInteractionStatus(
        activeInteractionId,
        "confirmed",
        res.responseText,
        res.dataCards
      );
    }
    if (ttsEnabled) {
      speakText(res.speechText, {
        language: voiceLanguage,
        onEnd: () => setVoiceStatus("idle"),
      });
    }
  };

  const handleCancel = () => {
    if (!pendingConfirmation) return;
    const res = cancelVoiceAction(
      pendingConfirmation,
      lastFinalTranscriptRef.current || pendingConfirmation.summary,
      voiceLanguage,
      "voice"
    );
    setPendingConfirmation(null);
    setResponseText(res.responseText);
    setDataCards([]);
    if (activeInteractionId) {
      updateLatestVoiceInteractionStatus(
        activeInteractionId,
        "cancelled",
        res.responseText,
        []
      );
    }
  };

  const handleClose = () => {
    stopListening();
    stopSpeaking();
    setVoiceStatus("idle");
    setVoiceDrawerOpen(false);
  };

  // Stop active listening if drawer is closed externally
  useEffect(() => {
    if (!voiceDrawerOpen && voiceStatus === "listening") {
      stopListening();
      setVoiceStatus("idle");
    }
  }, [voiceDrawerOpen, voiceStatus, setVoiceStatus]);

  const lastFiveHistory = voiceHistory.slice(0, 5);
  const displayTranscript = interimTranscript || transcript;

  return (
    <AnimatePresence>
      {voiceDrawerOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 z-40 bg-slate-950/25 backdrop-blur-xs"
          />

          {/* Slide-over glass panel from right */}
          <motion.aside
            initial={{ x: "100%", opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0.5 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            aria-label="NYEE AI Voice Assistant Drawer"
            className="fixed top-0 right-0 z-50 flex h-full w-full max-w-md flex-col border-l border-white/45 dark:border-white/15 bg-white/78 dark:bg-slate-950/82 backdrop-blur-2xl shadow-[-16px_0_48px_rgba(15,23,42,0.18)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/40 dark:border-white/10 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-[#007AFF] to-sky-400 text-white shadow-[0_4px_14px_rgba(0,122,255,0.35)]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    NYEE Voice Assistant
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                    State: {voiceStatus} · {voiceLanguage === "en-IN" ? "EN" : "తెలుగు"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Language toggle */}
                <div className="flex rounded-xl border border-white/50 dark:border-white/15 bg-white/60 dark:bg-white/5 p-0.5 text-[11px] font-medium">
                  {(["en-IN", "te-IN"] as VoiceLanguage[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setVoiceLanguage(lang)}
                      className={`rounded-lg px-2 py-1 transition-colors cursor-pointer ${
                        voiceLanguage === lang
                          ? "bg-[#007AFF] text-white shadow-xs"
                          : "text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-white/10"
                      }`}
                    >
                      {lang === "en-IN" ? "EN" : "తెలుగు"}
                    </button>
                  ))}
                </div>

                {/* TTS toggle */}
                <button
                  type="button"
                  onClick={() => {
                    if (ttsEnabled) stopSpeaking();
                    setTtsEnabled((v) => !v);
                  }}
                  title={ttsEnabled ? "Mute voice replies" : "Enable voice replies"}
                  className="rounded-xl border border-white/45 dark:border-white/15 bg-white/55 dark:bg-white/5 p-2 text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {ttsEnabled ? (
                    <Volume2 className="h-4 w-4 text-[#007AFF]" />
                  ) : (
                    <VolumeX className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close voice assistant"
                  className="rounded-xl p-2 text-slate-500 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {/* a. Live Waveform + Mic Control */}
              <div className="space-y-2.5">
                <WaveformVisualizer
                  active={voiceStatus === "listening"}
                  height={56}
                />
                <div className="flex items-center justify-between gap-2">
                  <SpringPressable className="flex-1">
                    <GlassButton
                      variant={voiceStatus === "listening" ? "danger" : "primary"}
                      size="md"
                      onClick={handleToggleListening}
                      className="w-full"
                      icon={
                        voiceStatus === "listening" ? (
                          <MicOff className="h-4 w-4" />
                        ) : (
                          <Mic className="h-4 w-4" />
                        )
                      }
                    >
                      {voiceStatus === "listening"
                        ? "Stop Listening"
                        : speechSupported
                          ? "Tap to Speak"
                          : "Mic Unavailable (Use Text)"}
                    </GlassButton>
                  </SpringPressable>
                </div>

                {speechError && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-50/80 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{speechError}</span>
                  </div>
                )}
              </div>

              {/* b. Transcript Display */}
              <GlassCard variant="subtle" className="p-3.5">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Transcript
                  </span>
                  {interimTranscript && (
                    <span className="text-[10px] font-medium text-[#007AFF] animate-pulse">
                      Listening live…
                    </span>
                  )}
                </div>
                <p
                  className={`text-sm leading-relaxed ${
                    displayTranscript
                      ? "text-slate-900 dark:text-slate-100 font-medium"
                      : "text-slate-400 dark:text-slate-500 italic"
                  }`}
                >
                  {displayTranscript ||
                    'Say or type a command, e.g. "How many blue M shirts are left?"'}
                </p>
              </GlassCard>

              {/* c. Text Input Fallback */}
              <form onSubmit={handleTextSubmit} className="space-y-2">
                <GlassInput
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Type a command (English or Tenglish)..."
                  aria-label="Voice assistant text command input"
                  rightSlot={
                    <SpringPressable>
                      <GlassButton
                        type="submit"
                        variant="primary"
                        size="sm"
                        disabled={!textInput.trim()}
                        icon={<Send className="h-3.5 w-3.5" />}
                      >
                        Run
                      </GlassButton>
                    </SpringPressable>
                  }
                />

                {/* Quick sample command chips */}
                <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  {SAMPLE_COMMANDS.map((cmd) => (
                    <button
                      key={cmd}
                      type="button"
                      onClick={() => void processCommand(cmd, "text")}
                      className="shrink-0 rounded-full border border-white/55 dark:border-white/15 bg-white/55 dark:bg-white/[0.06] px-2.5 py-1 text-[11px] text-slate-700 dark:text-slate-300 hover:bg-white/85 dark:hover:bg-white/15 transition-colors cursor-pointer"
                    >
                      {cmd}
                    </button>
                  ))}
                </div>
              </form>

              {/* d. Intent Badge */}
              {activeIntent && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-between"
                >
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#007AFF]/35 bg-[#007AFF]/12 px-3 py-1 text-xs font-semibold text-[#007AFF] dark:text-sky-300">
                    {getIntentIcon(activeIntent.intent)}
                    <span>{activeIntent.label}</span>
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {Math.round(activeIntent.confidence * 100)}% match
                  </span>
                </motion.div>
              )}

              {/* f. Confirmation Card (for write operations) */}
              <AnimatePresence>
                {pendingConfirmation && (
                  <ConfirmationCard
                    data={pendingConfirmation}
                    onConfirm={handleConfirm}
                    onCancel={handleCancel}
                  />
                )}
              </AnimatePresence>

              {/* e. Response Area */}
              <GlassCard variant="default" className="p-4 space-y-3" animateEntrance>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Assistant Response
                </div>
                <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                  {responseText}
                </p>

                {undoAction && (
                  <div className="flex justify-end">
                    <GlassButton
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        try {
                          const msg = await undoVoiceActionAsync(undoAction);
                          setUndoAction(null);
                          setResponseText(msg);
                        } catch (err) {
                          setResponseText(
                            err instanceof Error ? err.message : "Could not reverse action."
                          );
                        }
                      }}
                    >
                      {undoAction.label}
                    </GlassButton>
                  </div>
                )}

                {dataCards.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {dataCards.map((card, cardIdx) => (
                      <div
                        key={card.id ?? `${card.title}-${cardIdx}`}
                        className="rounded-xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.04] p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {card.title}
                            </div>
                            {card.subtitle && (
                              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                {card.subtitle}
                              </div>
                            )}
                          </div>
                          {card.badge && (
                            <span
                              className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getBadgeToneClasses(card.badgeTone)}`}
                            >
                              {card.badge}
                            </span>
                          )}
                        </div>

                        {card.metrics && card.metrics.length > 0 && (
                          <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-200/50 dark:border-white/10 pt-2">
                            {card.metrics.map((m) => (
                              <div key={m.label}>
                                <div className="text-[10px] text-slate-400">
                                  {m.label}
                                </div>
                                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                                  {m.value}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>

              {/* g. History (Last 5 voice interactions) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    Recent History ({lastFiveHistory.length}/5)
                  </span>
                </div>

                {lastFiveHistory.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300/60 dark:border-white/15 px-3 py-3 text-center text-xs text-slate-400">
                    No recent interactions yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {lastFiveHistory.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => void processCommand(item.transcript, "text")}
                        className="w-full text-left rounded-xl border border-white/45 dark:border-white/10 bg-white/50 dark:bg-white/[0.04] hover:bg-white/80 dark:hover:bg-white/[0.08] px-3 py-2.5 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[#007AFF] dark:text-sky-300">
                            {item.intentLabel}
                          </span>
                          <span className="text-[10px] uppercase tracking-wider text-slate-400">
                            {item.status.replace("_", " ")}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                          &ldquo;{item.transcript}&rdquo;
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {item.responseText}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
