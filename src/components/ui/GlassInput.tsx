"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

function renderPrefixIcon(icon: LucideIcon | React.ReactNode | undefined) {
  if (!icon) return null;
  if (React.isValidElement(icon)) {
    return <span className="text-[#6E6E73] flex items-center">{icon}</span>;
  }
  if (typeof icon === "function") {
    const IconComponent = icon as LucideIcon;
    return <IconComponent className="w-4 h-4 text-[#6E6E73]" />;
  }
  return null;
}

export interface GlassInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: LucideIcon | React.ReactNode;
  rightElement?: React.ReactNode;
  rightSlot?: React.ReactNode;
  containerClassName?: string;
}

export const GlassInput = React.forwardRef<HTMLInputElement, GlassInputProps>(
  function GlassInput(
    {
      label,
      error,
      hint,
      icon,
      rightElement,
      rightSlot,
      containerClassName,
      className,
      id,
      ...props
    },
    ref
  ) {
    const resolvedRightElement = rightElement ?? rightSlot;
    const inputId = id ?? (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className={cn("flex flex-col gap-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-medium text-[#1D1D1F] tracking-[-0.01em]"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {icon && (
            <div className="absolute left-3.5 pointer-events-none flex items-center">
              {renderPrefixIcon(icon)}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              "w-full h-10 rounded-2xl bg-white/80 backdrop-blur-xl text-sm text-[#1D1D1F] placeholder:text-[#6E6E73]/75",
              "border transition-all outline-none shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)]",
              error
                ? "border-[#FF3B30] focus:ring-4 focus:ring-[#FF3B30]/15"
                : "border-black/10 focus:border-[#0071E3] focus:ring-4 focus:ring-[#0071E3]/15",
              icon ? "pl-10" : "pl-3.5",
              resolvedRightElement ? "pr-10" : "pr-3.5",
              props.disabled && "opacity-60 cursor-not-allowed bg-[#F5F5F7]",
              className
            )}
            {...props}
          />
          {resolvedRightElement && (
            <div className="absolute right-3 flex items-center">
              {resolvedRightElement}
            </div>
          )}
        </div>
        {error ? (
          <p className="text-xs text-[#FF3B30] font-medium">{error}</p>
        ) : hint ? (
          <p className="text-xs text-[#6E6E73]">{hint}</p>
        ) : null}
      </div>
    );
  }
);

export interface GlassSelectOption {
  value: string;
  label: string;
}

export interface GlassSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: LucideIcon | React.ReactNode;
  options?: GlassSelectOption[];
  containerClassName?: string;
}

export const GlassSelect = React.forwardRef<
  HTMLSelectElement,
  GlassSelectProps
>(function GlassSelect(
  {
    label,
    error,
    hint,
    icon,
    options,
    children,
    containerClassName,
    className,
    id,
    ...props
  },
  ref
) {
  const selectId =
    id ?? (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      {label && (
        <label
          htmlFor={selectId}
          className="text-xs font-medium text-[#1D1D1F] tracking-[-0.01em]"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <div className="absolute left-3.5 pointer-events-none flex items-center">
            {renderPrefixIcon(icon)}
          </div>
        )}
        <select
          ref={ref}
          id={selectId}
          className={cn(
            "w-full h-10 appearance-none rounded-2xl bg-white/80 backdrop-blur-xl text-sm text-[#1D1D1F]",
            "border transition-all outline-none shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)] pr-9",
            error
              ? "border-[#FF3B30] focus:ring-4 focus:ring-[#FF3B30]/15"
              : "border-black/10 focus:border-[#0071E3] focus:ring-4 focus:ring-[#0071E3]/15",
            icon ? "pl-10" : "pl-3.5",
            props.disabled && "opacity-60 cursor-not-allowed bg-[#F5F5F7]",
            className
          )}
          {...props}
        >
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown className="w-4 h-4 text-[#6E6E73] pointer-events-none absolute right-3" />
      </div>
      {error ? (
        <p className="text-xs text-[#FF3B30] font-medium">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[#6E6E73]">{hint}</p>
      ) : null}
    </div>
  );
});

export interface GlassTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

export const GlassTextarea = React.forwardRef<
  HTMLTextAreaElement,
  GlassTextareaProps
>(function GlassTextarea(
  { label, error, hint, containerClassName, className, id, rows = 3, ...props },
  ref
) {
  const textareaId =
    id ?? (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      {label && (
        <label
          htmlFor={textareaId}
          className="text-xs font-medium text-[#1D1D1F] tracking-[-0.01em]"
        >
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        className={cn(
          "w-full rounded-2xl bg-white/80 backdrop-blur-xl px-3.5 py-2.5 text-sm text-[#1D1D1F] placeholder:text-[#6E6E73]/75",
          "border transition-all outline-none shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)] resize-y",
          error
            ? "border-[#FF3B30] focus:ring-4 focus:ring-[#FF3B30]/15"
            : "border-black/10 focus:border-[#0071E3] focus:ring-4 focus:ring-[#0071E3]/15",
          props.disabled && "opacity-60 cursor-not-allowed bg-[#F5F5F7]",
          className
        )}
        {...props}
      />
      {error ? (
        <p className="text-xs text-[#FF3B30] font-medium">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[#6E6E73]">{hint}</p>
      ) : null}
    </div>
  );
});
