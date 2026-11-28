"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { SpringPressable } from "./SpringPressable";
import { cn } from "@/lib/utils";

export interface GlassCardProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  icon?: LucideIcon | React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  padding?: "none" | "sm" | "md" | "lg";
  variant?: "default" | "elevated" | "warning" | "subtle";
  animateEntrance?: boolean;
  onClick?: React.MouseEventHandler<HTMLElement>;
}

const PADDING_CLASSES: Record<NonNullable<GlassCardProps["padding"]>, string> = {
  none: "p-0",
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
};

function renderHeaderIcon(icon: LucideIcon | React.ReactNode | undefined) {
  if (!icon) return null;
  if (React.isValidElement(icon)) {
    return (
      <div className="w-9 h-9 rounded-xl bg-[#F5F5F7] border border-black/[0.06] flex items-center justify-center text-[#0071E3] shrink-0">
        {icon}
      </div>
    );
  }
  if (typeof icon === "function") {
    const IconComponent = icon as LucideIcon;
    return (
      <div className="w-9 h-9 rounded-xl bg-[#F5F5F7] border border-black/[0.06] flex items-center justify-center text-[#0071E3] shrink-0">
        <IconComponent className="w-[18px] h-[18px]" />
      </div>
    );
  }
  return null;
}

export function GlassCard({
  children,
  title,
  subtitle,
  icon,
  actions,
  className,
  bodyClassName,
  padding = "md",
  onClick,
}: GlassCardProps) {
  const hasHeader = Boolean(title || subtitle || icon || actions);

  return (
    <SpringPressable
      as="div"
      onClick={onClick}
      className={cn(
        "glass-card rounded-3xl overflow-hidden",
        !onClick && "!cursor-default",
        PADDING_CLASSES[padding],
        className
      )}
    >
      {hasHeader && (
        <div
          className={cn(
            "flex items-start justify-between gap-4",
            padding === "none" ? "px-5 pt-5 pb-3" : "mb-4"
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            {renderHeaderIcon(icon)}
            <div className="min-w-0">
              {title && (
                <h3 className="text-[15px] font-semibold text-[#1D1D1F] tracking-[-0.015em] truncate">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs text-[#6E6E73] mt-0.5 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {actions && (
            <div className="flex items-center gap-2 shrink-0">{actions}</div>
          )}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </SpringPressable>
  );
}
