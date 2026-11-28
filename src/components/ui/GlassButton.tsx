"use client";

import React from "react";
import { Loader2, type LucideIcon } from "lucide-react";
import { SpringPressable } from "./SpringPressable";
import { cn } from "@/lib/utils";

export type GlassButtonVariant =
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "ghost";

export type GlassButtonSize = "sm" | "md" | "lg";

export interface GlassButtonProps {
  children: React.ReactNode;
  variant?: GlassButtonVariant;
  size?: GlassButtonSize;
  icon?: LucideIcon | React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  type?: "button" | "submit" | "reset";
  onClick?: React.MouseEventHandler<HTMLElement>;
  className?: string;
  title?: string;
  "aria-label"?: string;
}

const VARIANT_CLASSES: Record<GlassButtonVariant, string> = {
  primary:
    "bg-[#0071E3] text-white border border-[#0071E3] shadow-[0_6px_20px_rgba(0,113,227,0.24)] hover:bg-[#0077ED]",
  secondary:
    "bg-white/80 backdrop-blur-xl text-[#1D1D1F] border border-black/10 shadow-[0_4px_16px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,0.9)] hover:bg-white",
  success:
    "bg-[#34C759] text-white border border-[#34C759] shadow-[0_6px_18px_rgba(52,199,89,0.24)] hover:bg-[#2EB850]",
  warning:
    "bg-[#FF9F0A] text-white border border-[#FF9F0A] shadow-[0_6px_18px_rgba(255,159,10,0.24)] hover:bg-[#F59500]",
  danger:
    "bg-[#FF3B30] text-white border border-[#FF3B30] shadow-[0_6px_18px_rgba(255,59,48,0.24)] hover:bg-[#F03227]",
  ghost:
    "bg-transparent text-[#1D1D1F] border border-transparent hover:bg-black/[0.04]",
};

const SIZE_CLASSES: Record<GlassButtonSize, string> = {
  sm: "h-8 px-3 text-xs rounded-xl gap-1.5",
  md: "h-10 px-4 text-sm rounded-2xl gap-2",
  lg: "h-12 px-5 text-[15px] rounded-2xl gap-2.5",
};

const ICON_SIZES: Record<GlassButtonSize, string> = {
  sm: "w-3.5 h-3.5",
  md: "w-4 h-4",
  lg: "w-[18px] h-[18px]",
};

function renderButtonIcon(
  icon: LucideIcon | React.ReactNode | undefined,
  size: GlassButtonSize,
  loading: boolean
) {
  if (loading) {
    return <Loader2 className={cn(ICON_SIZES[size], "animate-spin shrink-0")} />;
  }
  if (!icon) return null;
  if (React.isValidElement(icon)) {
    return <span className="shrink-0 flex items-center">{icon}</span>;
  }
  if (typeof icon === "function") {
    const IconComponent = icon as LucideIcon;
    return <IconComponent className={cn(ICON_SIZES[size], "shrink-0")} />;
  }
  return <span className="shrink-0 flex items-center">{icon}</span>;
}

export function GlassButton({
  children,
  variant = "secondary",
  size = "md",
  icon,
  loading = false,
  disabled = false,
  fullWidth = false,
  type = "button",
  onClick,
  className,
  title,
  "aria-label": ariaLabel,
}: GlassButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <SpringPressable
      as="button"
      type={type}
      disabled={isDisabled}
      onClick={onClick}
      title={title}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center justify-center font-medium tracking-[-0.01em] transition-colors select-none whitespace-nowrap",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && "w-full",
        className
      )}
    >
      {renderButtonIcon(icon, size, loading)}
      <span>{children}</span>
    </SpringPressable>
  );
}
