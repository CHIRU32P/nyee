"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Mic, Sparkles } from "lucide-react";
import { SpringPressable } from "@/components/ui/";
import { useNyeeStore } from "@/lib/store";

export interface VoiceOrbProps {
  onActivate?: () => void;
}

export function VoiceOrb({ onActivate }: VoiceOrbProps) {
  const voiceStatus = useNyeeStore((s) => s.voiceStatus);
  const voiceDrawerOpen = useNyeeStore((s) => s.voiceDrawerOpen);
  const setVoiceDrawerOpen = useNyeeStore((s) => s.setVoiceDrawerOpen);

  const handleToggle = () => {
    if (onActivate) {
      onActivate();
      return;
    }
    setVoiceDrawerOpen(!voiceDrawerOpen);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setVoiceDrawerOpen(!useNyeeStore.getState().voiceDrawerOpen);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setVoiceDrawerOpen]);

  const isListening = voiceStatus === "listening";
  const isProcessing = voiceStatus === "processing" || voiceStatus === "executing";
  const isSpeaking = voiceStatus === "speaking";
  const isError = voiceStatus === "error";

  const statusLabel =
    voiceStatus === "listening"
      ? "Listening…"
      : voiceStatus === "processing"
        ? "Thinking…"
        : voiceStatus === "executing"
          ? "Running…"
          : voiceStatus === "speaking"
            ? "Speaking…"
            : voiceStatus === "completed"
              ? "Done"
              : voiceStatus === "error"
                ? "Needs input"
                : "NYEE AI";

  return (
    <div className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 flex flex-col items-end gap-2">
      {/* Subtle keyboard hint pill */}
      <AnimatePresence>
        {!voiceDrawerOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="hidden sm:flex items-center gap-1.5 rounded-full border border-white/50 dark:border-white/15 bg-white/70 dark:bg-slate-900/75 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 backdrop-blur-xl shadow-sm"
          >
            <Sparkles className={`h-3 w-3 ${isError ? "text-[#FF3B30]" : isSpeaking ? "text-[#34C759]" : "text-[#007AFF]"}`} />
            <span>{statusLabel}</span>
            <kbd className="rounded bg-slate-900/10 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">
              ⌘K
            </kbd>
          </motion.div>
        )}
      </AnimatePresence>

      <SpringPressable scaleOnTap={0.9} scaleOnHover={1.05}>
        <motion.button
          type="button"
          onClick={handleToggle}
          aria-label="Toggle NYEE AI Voice Assistant"
          aria-expanded={voiceDrawerOpen}
          animate={{
            scale: isListening ? 1.1 : 1,
          }}
          transition={{ type: "spring", stiffness: 360, damping: 22 }}
          className={`relative flex h-16 w-16 items-center justify-center rounded-full border backdrop-blur-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-[#007AFF]/40 transition-colors cursor-pointer ${
            isListening
              ? "nyee-orb-listening border-[#007AFF]/80 bg-gradient-to-br from-white/95 via-sky-100/90 to-[#007AFF]/35 text-[#007AFF]"
              : "nyee-orb-idle border-white/75 dark:border-white/25 bg-gradient-to-br from-white/90 via-sky-50/85 to-blue-100/75 dark:from-slate-800/90 dark:via-slate-900/85 dark:to-[#007AFF]/25 text-slate-900 dark:text-white"
          }`}
        >
          {/* Outer Apple Blue active ring when listening */}
          {isListening && (
            <motion.span
              initial={{ opacity: 0.7, scale: 0.95 }}
              animate={{ opacity: [0.85, 0.25, 0.85], scale: [1, 1.28, 1] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-[#007AFF]/70 shadow-[0_0_24px_rgba(0,122,255,0.55)]"
            />
          )}

          {/* Subtle idle halo */}
          {!isListening && !isProcessing && (
            <motion.span
              animate={{ opacity: [0.35, 0.7, 0.35], scale: [0.98, 1.08, 0.98] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-tr from-[#007AFF]/25 via-sky-300/20 to-white/30 blur-md"
            />
          )}

          {/* Inner specular highlight */}
          <span className="pointer-events-none absolute inset-1 rounded-full border border-white/60 dark:border-white/15" />

          {/* Status icon */}
          <span className="relative z-10 flex items-center justify-center">
            {isProcessing ? (
              <Loader2 className="h-6 w-6 animate-spin text-[#007AFF]" />
            ) : (
              <Mic
                className={`h-6 w-6 transition-transform ${
                  isListening ? "scale-110 text-[#007AFF]" : ""
                }`}
              />
            )}
          </span>
        </motion.button>
      </SpringPressable>
    </div>
  );
}
