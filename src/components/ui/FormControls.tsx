"use client";

import React from "react";
import { motion } from "framer-motion";
import { SpringPressable } from "./SpringPressable";

export interface GlassInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export function GlassInput({
  label,
  error,
  icon,
  className = "",
  id,
  ...props
}: GlassInputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-medium tracking-wide text-slate-300"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <span className="pointer-events-none absolute left-3 text-slate-400">
            {icon}
          </span>
        )}
        <input
          id={inputId}
          className={`w-full rounded-xl border border-white/15 bg-white/[0.07] px-3.5 py-2.5 text-sm text-white placeholder-slate-400/70 backdrop-blur-md transition-all focus:border-indigo-400/60 focus:bg-white/[0.11] focus:outline-none focus:ring-2 focus:ring-indigo-500/25 ${
            icon ? "pl-9" : ""
          } ${error ? "border-rose-400/60" : ""} ${className}`}
          {...props}
        />
      </div>
      {error && <span className="text-xs text-rose-300">{error}</span>}
    </div>
  );
}

export interface GlassTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export function GlassTextarea({
  label,
  error,
  className = "",
  id,
  ...props
}: GlassTextareaProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-medium tracking-wide text-slate-300"
        >
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={`w-full rounded-xl border border-white/15 bg-white/[0.07] px-3.5 py-2.5 text-sm text-white placeholder-slate-400/70 backdrop-blur-md transition-all focus:border-indigo-400/60 focus:bg-white/[0.11] focus:outline-none focus:ring-2 focus:ring-indigo-500/25 ${
          error ? "border-rose-400/60" : ""
        } ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-rose-300">{error}</span>}
    </div>
  );
}

export interface GlassSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

export function GlassSelect({
  label,
  error,
  options,
  className = "",
  id,
  ...props
}: GlassSelectProps) {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="text-xs font-medium tracking-wide text-slate-300"
        >
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full rounded-xl border border-white/15 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white backdrop-blur-md transition-all focus:border-indigo-400/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 ${
          error ? "border-rose-400/60" : ""
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-slate-900 text-white">
            {opt.label}
          </option>
        ))}
      </select>
      {error && <span className="text-xs text-rose-300">{error}</span>}
    </div>
  );
}

export interface SpringToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}

export function SpringToggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}: SpringToggleProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      {(label || description) && (
        <div className="flex flex-col">
          {label && (
            <span className="text-sm font-medium text-white">{label}</span>
          )}
          {description && (
            <span className="text-xs text-slate-400">{description}</span>
          )}
        </div>
      )}
      <SpringPressable
        role="switch"
        aria-checked={checked}
        aria-label={label ?? "Toggle"}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors ${
          checked
            ? "border-indigo-400/60 bg-indigo-500/75 shadow-[0_0_16px_rgba(99,102,241,0.45)]"
            : "border-white/20 bg-white/10"
        }`}
      >
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 520, damping: 32 }}
          className={`h-5 w-5 rounded-full bg-white shadow-md ${
            checked ? "ml-auto" : "mr-auto"
          }`}
        />
      </SpringPressable>
    </div>
  );
}
