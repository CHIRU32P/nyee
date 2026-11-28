"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

export interface WaveformVisualizerProps {
  active: boolean;
  height?: number;
  barCount?: number;
  className?: string;
}

export function WaveformVisualizer({
  active,
  height = 56,
  barCount = 28,
  className = "",
}: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let audioCtx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let mediaStream: MediaStream | null = null;
    let dataArray: Uint8Array<ArrayBuffer> | null = null;
    let isCancelled = false;

    const setupAudio = async () => {
      if (!active) {
        setFallbackMode(false);
        return;
      }

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia ||
        typeof AudioContext === "undefined"
      ) {
        setFallbackMode(true);
        return;
      }

      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (isCancelled) {
          mediaStream.getTracks().forEach((t) => t.stop());
          return;
        }
        const AudioCtx = window.AudioContext;
        audioCtx = new AudioCtx();
        const source = audioCtx.createMediaStreamSource(mediaStream);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.82;
        source.connect(analyser);
        dataArray = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        setFallbackMode(false);
      } catch {
        setFallbackMode(true);
      }
    };

    setupAudio();

    const draw = (time: number) => {
      if (isCancelled) return;
      const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
      const width = canvas.clientWidth || 320;
      const targetHeight = height;

      if (canvas.width !== width * dpr || canvas.height !== targetHeight * dpr) {
        canvas.width = width * dpr;
        canvas.height = targetHeight * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, targetHeight);

      if (analyser && dataArray && active) {
        analyser.getByteFrequencyData(dataArray);
      }

      const gap = 4;
      const totalGap = gap * (barCount - 1);
      const barWidth = Math.max(2.5, (width - totalGap) / barCount);

      const gradient = ctx.createLinearGradient(0, targetHeight, 0, 0);
      gradient.addColorStop(0, "rgba(0, 122, 255, 0.72)");
      gradient.addColorStop(0.55, "rgba(56, 189, 248, 0.92)");
      gradient.addColorStop(1, "rgba(191, 219, 254, 0.98)");

      for (let i = 0; i < barCount; i++) {
        let normalized = 0.14;
        if (active) {
          if (analyser && dataArray && !fallbackMode) {
            const binIndex = Math.min(
              dataArray.length - 1,
              Math.floor((i / barCount) * (dataArray.length * 0.7))
            );
            normalized = Math.max(0.14, dataArray[binIndex] / 255);
          } else {
            // Smooth procedural Apple-style fallback wave
            const wave =
              Math.sin(time * 0.0055 + i * 0.45) * 0.32 +
              Math.cos(time * 0.0032 - i * 0.25) * 0.22 +
              0.46;
            normalized = Math.max(0.16, Math.min(0.95, wave));
          }
        } else {
          normalized = 0.12 + 0.04 * Math.sin(time * 0.002 + i * 0.4);
        }

        const barHeight = Math.max(4, normalized * (targetHeight - 8));
        const x = i * (barWidth + gap);
        const y = (targetHeight - barHeight) / 2;
        const radius = barWidth / 2;

        ctx.fillStyle = active ? gradient : "rgba(148, 163, 184, 0.45)";
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, radius);
        ctx.fill();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      isCancelled = true;
      window.cancelAnimationFrame(rafId);
      if (mediaStream) {
        mediaStream.getTracks().forEach((track) => track.stop());
      }
      if (audioCtx && audioCtx.state !== "closed") {
        audioCtx.close().catch(() => {});
      }
    };
  }, [active, barCount, height, fallbackMode]);

  return (
    <motion.div
      initial={{ opacity: 0.7 }}
      animate={{ opacity: 1 }}
      className={`relative w-full overflow-hidden rounded-2xl border border-white/45 dark:border-white/15 bg-white/45 dark:bg-slate-900/50 px-3 py-2 backdrop-blur-xl ${className}`}
    >
      <canvas
        ref={canvasRef}
        style={{ height: `${height}px` }}
        className="block w-full"
        aria-label={active ? "Live voice waveform" : "Idle voice waveform"}
      />
      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full ${
              active ? "bg-[#007AFF] animate-pulse" : "bg-slate-400"
            }`}
          />
          {active
            ? fallbackMode
              ? "Listening (animated wave fallback)"
              : "Live microphone waveform"
            : "Mic idle — tap orb or type below"}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
          {active ? "Active" : "Standby"}
        </span>
      </div>
    </motion.div>
  );
}
