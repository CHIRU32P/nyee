"use client";

import React from "react";
import {
  Minus,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { SpringPressable } from "./SpringPressable";
import { AnimatedNumber } from "./AnimatedNumber";
import { cn, formatCurrency } from "@/lib/utils";

export interface StatCardProps {
  label: string;
  value: number | string;
  icon?: LucideIcon | React.ReactNode;
  isCurrency?: boolean;
  currencyDecimals?: number;
  trend?: number;
  trendLabel?: string;
  accent?: "blue" | "success" | "warning" | "critical" | "neutral";
  subtitle?: string;
  onClick?: React.MouseEventHandler<HTMLElement>;
  className?: string;
}

const ACCENT_ICON_STYLES: Record<
  NonNullable<StatCardProps["accent"]>,
  string
> = {
  blue: "bg-[#0071E3]/10 text-[#0071E3]",
  success: "bg-[#34C759]/12 text-[#248A3D]",
  warning: "bg-[#FF9F0A]/14 text-[#B25000]",
  critical: "bg-[#FF3B30]/12 text-[#D70015]",
  neutral: "bg-[#F5F5F7] text-[#1D1D1F]",
};

function renderStatIcon(icon: LucideIcon | React.ReactNode | undefined) {
  if (!icon) return null;
  if (React.isValidElement(icon)) return icon;
  if (typeof icon === "function") {
    const IconComponent = icon as LucideIcon;
    return <IconComponent className="w-[18px] h-[18px]" />;
  }
  return null;
}

export function StatCard({
  label,
  value,
  icon,
  isCurrency = false,
  currencyDecimals = 0,
  trend,
  trendLabel,
  accent = "blue",
  subtitle,
  onClick,
  className,
}: StatCardProps) {
  const formattedValue =
    typeof value === "number"
      ? isCurrency
        ? formatCurrency(value, { decimals: currencyDecimals })
        : new Intl.NumberFormat("en-IN").format(value)
      : value;

  const hasTrend = typeof trend === "number";
  const isPositive = (trend ?? 0) > 0;
  const isNegative = (trend ?? 0) < 0;

  return (
    <SpringPressable
      as="div"
      onClick={onClick}
      className={cn(
        "glass-card rounded-3xl p-5 flex flex-col justify-between gap-3",
        !onClick && "!cursor-default",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-[#6E6E73] tracking-[-0.01em]">
          {label}
        </span>
        {icon && (
          <div
            className={cn(
              "w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 border border-black/[0.04]",
              ACCENT_ICON_STYLES[accent]
            )}
          >
            {renderStatIcon(icon)}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="text-2xl sm:text-[26px] font-semibold text-[#1D1D1F] tracking-[-0.025em] tabular-nums leading-tight">
          {typeof value === "number" ? (
            <AnimatedNumber
              value={value}
              formatter={(v) =>
                isCurrency
                  ? formatCurrency(v, { decimals: currencyDecimals })
                  : Math.round(v).toLocaleString("en-IN")
              }
            />
          ) : (
            formattedValue
          )}
        </div>

        {(hasTrend || subtitle) && (
          <div className="flex items-center gap-2 flex-wrap">
            {hasTrend && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full tabular-nums",
                  isPositive && "bg-[#34C759]/12 text-[#248A3D]",
                  isNegative && "bg-[#FF3B30]/12 text-[#D70015]",
                  !isPositive && !isNegative && "bg-[#F5F5F7] text-[#6E6E73]"
                )}
              >
                {isPositive ? (
                  <TrendingUp className="w-3 h-3" />
                ) : isNegative ? (
                  <TrendingDown className="w-3 h-3" />
                ) : (
                  <Minus className="w-3 h-3" />
                )}
                {isPositive ? "+" : ""}
                {trend}%
              </span>
            )}
            {(trendLabel || subtitle) && (
              <span className="text-xs text-[#6E6E73]">
                {trendLabel ?? subtitle}
              </span>
            )}
          </div>
        )}
      </div>
    </SpringPressable>
  );
}
