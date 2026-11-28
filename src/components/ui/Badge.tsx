import React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "neutral"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "glass";

export type BadgeSize = "sm" | "md";

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-[#F5F5F7] text-[#1D1D1F] border border-black/[0.06]",
  primary: "bg-[#0071E3]/10 text-[#0071E3] border border-[#0071E3]/20",
  success: "bg-[#34C759]/14 text-[#1E7E34] border border-[#34C759]/25",
  warning: "bg-[#FF9F0A]/14 text-[#A65300] border border-[#FF9F0A]/25",
  danger: "bg-[#FF3B30]/12 text-[#C81E1E] border border-[#FF3B30]/20",
  glass:
    "bg-white/75 backdrop-blur-md text-[#1D1D1F] border border-white/80 shadow-xs",
};

const DOT_COLORS: Record<BadgeVariant, string> = {
  neutral: "bg-[#6E6E73]",
  primary: "bg-[#0071E3]",
  success: "bg-[#34C759]",
  warning: "bg-[#FF9F0A]",
  danger: "bg-[#FF3B30]",
  glass: "bg-[#0071E3]",
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: "text-[11px] px-2 py-0.5 rounded-full gap-1.5",
  md: "text-xs px-2.5 py-1 rounded-full gap-1.5",
};

export function Badge({
  children,
  variant = "neutral",
  size = "sm",
  dot = false,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center font-medium leading-none whitespace-nowrap tracking-[-0.01em]",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
    >
      {dot && (
        <span
          className={cn("w-1.5 h-1.5 rounded-full shrink-0", DOT_COLORS[variant])}
        />
      )}
      {children}
    </span>
  );
}
