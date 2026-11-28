"use client";

import React from "react";
import { motion } from "framer-motion";
import { useNyeeStore } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";
import { GlassCard } from "@/components/ui/GlassCard";
import { SpringPressable } from "@/components/ui/SpringPressable";
import { Badge } from "@/components/ui/Badge";
import { Zap, Bell, Clock } from "lucide-react";
import toast from "react-hot-toast";

export default function AutomationPage() {
  const rules = useNyeeStore((s) => s.automation.rules);
  const voiceLogs = useNyeeStore((s) => s.automation.voiceLogs);
  const toggleRule = useNyeeStore((s) => s.automation.toggleRule);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#1D1D1F]">Automation Engine</h2>
        <p className="text-xs text-[#6E6E73]">
          Configure smart retail triggers, EOD summaries, and owner-gated WhatsApp reminders
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rules.map((rule) => (
          <GlassCard key={rule.id} className="p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0071E3]/10 flex items-center justify-center shrink-0">
                  <Zap className="w-5 h-5 text-[#0071E3]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1D1D1F]">{rule.name}</p>
                  <p className="text-xs text-[#6E6E73] mt-0.5">{rule.description}</p>
                </div>
              </div>

              <SpringPressable
                onClick={() => {
                  toggleRule(rule.id);
                  toast.success(`${rule.name} ${rule.isEnabled ? "paused" : "enabled"}`);
                }}
              >
                <div
                  className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
                    rule.isEnabled ? "bg-[#34C759]" : "bg-black/15"
                  }`}
                >
                  <motion.div
                    layout
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    className={`w-5 h-5 rounded-full bg-white shadow-sm ${
                      rule.isEnabled ? "ml-auto" : "ml-0"
                    }`}
                  />
                </div>
              </SpringPressable>
            </div>

            <div className="flex items-center justify-between text-xs text-[#6E6E73] pt-2 border-t border-black/[0.05]">
              <div className="flex items-center gap-2">
                <Badge variant="neutral" size="sm">
                  {rule.channel}
                </Badge>
                <span>{rule.executionCount} runs</span>
              </div>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {rule.lastTriggeredAt ? formatDateTime(rule.lastTriggeredAt) : "Not run yet"}
              </span>
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Live Execution & Voice Audit Log */}
      <GlassCard className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="w-4 h-4 text-[#0071E3]" />
          <h3 className="text-sm font-semibold text-[#1D1D1F]">
            Recent Automation &amp; Voice Audit Log
          </h3>
        </div>
        <div className="space-y-2.5">
          {voiceLogs.slice(0, 8).map((log) => (
            <div
              key={log.id}
              className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-[#F5F5F7]/70 text-xs"
            >
              <div>
                <p className="font-medium text-[#1D1D1F]">&quot;{log.transcript}&quot;</p>
                <p className="text-[#6E6E73]">
                  Intent: {log.detectedIntent} · {log.actionTaken}
                </p>
              </div>
              <Badge
                variant={
                  log.status === "Confirmed" || log.status === "Executed"
                    ? "success"
                    : log.status === "Cancelled"
                      ? "warning"
                      : "danger"
                }
                size="sm"
              >
                {log.status}
              </Badge>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
