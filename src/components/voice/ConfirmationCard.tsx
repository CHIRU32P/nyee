"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  PackagePlus,
  Receipt,
  ShoppingCart,
  Wallet,
  X,
  IndianRupee,
} from "lucide-react";
import { GlassButton, GlassCard, SpringPressable } from "@/components/ui/";
import type { ConfirmationCardData } from "@/lib/voice/executor";
import type { VoiceIntentType } from "@/lib/voice/intents";

export interface ConfirmationCardProps {
  data: ConfirmationCardData;
  onConfirm: () => void;
  onCancel: () => void;
  disabled?: boolean;
}

function getActionIcon(intent: VoiceIntentType) {
  switch (intent) {
    case "add_stock":
      return <PackagePlus className="h-4 w-4 text-amber-600 dark:text-amber-300" />;
    case "create_bill":
      return <Receipt className="h-4 w-4 text-amber-600 dark:text-amber-300" />;
    case "record_expense":
      return <IndianRupee className="h-4 w-4 text-amber-600 dark:text-amber-300" />;
    case "record_udhar_payment":
      return <Wallet className="h-4 w-4 text-amber-600 dark:text-amber-300" />;
    case "create_purchase_order":
      return <ShoppingCart className="h-4 w-4 text-amber-600 dark:text-amber-300" />;
    default:
      return <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-300" />;
  }
}

export function ConfirmationCard({
  data,
  onConfirm,
  onCancel,
  disabled = false,
}: ConfirmationCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 360, damping: 26 }}
    >
      <GlassCard variant="warning" className="p-4 space-y-3">
        {/* Header with warning badge */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-400/35">
              {getActionIcon(data.intent)}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200 border border-amber-400/30">
                  {data.actionLabel}
                </span>
                <span className="text-[11px] font-medium text-amber-700/80 dark:text-amber-300/80">
                  Confirmation Required
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-100">
                {data.summary}
              </p>
            </div>
          </div>
        </div>

        {/* Affected items */}
        {data.affectedItems.length > 0 && (
          <div className="rounded-xl border border-amber-400/25 bg-white/60 dark:bg-slate-950/40 overflow-hidden">
            <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-amber-300/20">
              Affected Items & Amounts
            </div>
            <div className="divide-y divide-amber-200/30 dark:divide-white/5">
              {data.affectedItems.map((item, idx) => (
                <div
                  key={`${item.name}-${idx}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {item.detail}
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-semibold text-slate-900 dark:text-white">
                    {item.amount !== undefined
                      ? `₹${item.amount.toLocaleString("en-IN")}`
                      : item.quantity !== undefined
                        ? `+${item.quantity} pcs`
                        : ""}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Table of changes */}
        {data.changes.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-amber-400/25 bg-white/55 dark:bg-slate-950/35">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-amber-300/20 text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="px-3 py-1.5 font-semibold">Field</th>
                  <th className="px-3 py-1.5 font-semibold">Before</th>
                  <th className="px-3 py-1.5 font-semibold">After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-200/25 dark:divide-white/5">
                {data.changes.map((row) => (
                  <tr key={row.field}>
                    <td className="px-3 py-1.5 font-medium text-slate-700 dark:text-slate-300">
                      {row.field}
                    </td>
                    <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">
                      {row.before}
                    </td>
                    <td className="px-3 py-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                      {row.after}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Confirm / Cancel buttons */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <SpringPressable disabled={disabled}>
            <GlassButton
              variant="ghost"
              size="sm"
              onClick={onCancel}
              disabled={disabled}
              icon={<X className="h-3.5 w-3.5" />}
            >
              Cancel
            </GlassButton>
          </SpringPressable>
          <SpringPressable disabled={disabled}>
            <GlassButton
              variant="success"
              size="sm"
              onClick={onConfirm}
              disabled={disabled}
              icon={<Check className="h-3.5 w-3.5" />}
            >
              Confirm
            </GlassButton>
          </SpringPressable>
        </div>
      </GlassCard>
    </motion.div>
  );
}
