"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useNyeeStore } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";
import { StatCard } from "@/components/ui/StatCard";
import { GlassCard } from "@/components/ui/GlassCard";
import { SpringPressable } from "@/components/ui/SpringPressable";
import { Badge } from "@/components/ui/Badge";
import {
  IndianRupee,
  TrendingUp,
  AlertTriangle,
  CreditCard,
  Plus,
  Package,
  Mic,
  Wallet,
  Sparkles,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};
const item = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export default function DashboardPage() {
  const sales = useNyeeStore((s) => s.sales.history);
  const todaySales = useNyeeStore((s) => s.sales.todaySales);
  const lowStockItems = useNyeeStore((s) => s.inventory.lowStockItems);
  const tailoringJobs = useNyeeStore((s) => s.tailoring.jobs);
  const kpis = useNyeeStore((s) => s.dashboard.kpis);
  const setVoiceDrawerOpen = useNyeeStore((s) => s.setVoiceDrawerOpen);

  const estimatedProfit = useMemo(() => {
    const rev = todaySales.reduce((sum, s) => sum + s.grandTotal, 0);
    return Math.max(0, Math.round(rev * 0.34 - kpis.todayExpensesTotal));
  }, [todaySales, kpis.todayExpensesTotal]);

  const salesTrend = useMemo(() => {
    const baseDate = new Date("2026-11-25T12:00:00Z");
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(baseDate);
      d.setDate(d.getDate() - (6 - i));
      const dateStr = d.toISOString().split("T")[0];
      const daySales = sales
        .filter((s) => s.created_at.startsWith(dateStr))
        .reduce((sum, s) => sum + s.grandTotal, 0);
      return {
        date: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
        amount: daySales,
      };
    });
  }, [sales]);

  const pendingTailoringCount = useMemo(
    () => tailoringJobs.filter((j) => j.status === "Pending").length,
    [tailoringJobs]
  );

  const briefingText = useMemo(() => {
    const parts: string[] = [
      `Today's revenue is ${formatCurrency(kpis.todaySalesTotal, { decimals: 0 })} across ${kpis.todayBillsCount} bill(s) with an estimated net profit of ${formatCurrency(estimatedProfit, { decimals: 0 })}.`,
    ];
    if (lowStockItems.length > 0) {
      const topLow = lowStockItems[0];
      parts.push(
        `${lowStockItems.length} item(s) need restocking (starting with ${topLow.product.name} · ${topLow.variant.size}).`
      );
    }
    if (kpis.pendingUdharTotal > 0) {
      parts.push(
        `${formatCurrency(kpis.pendingUdharTotal, { decimals: 0 })} is pending in customer Udhar.`
      );
    }
    if (pendingTailoringCount > 0) {
      parts.push(`${pendingTailoringCount} alteration job(s) are pending.`);
    }
    return parts.join(" ");
  }, [
    kpis.todaySalesTotal,
    kpis.todayBillsCount,
    kpis.pendingUdharTotal,
    estimatedProfit,
    lowStockItems,
    pendingTailoringCount,
  ]);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-5">
      {/* AI Daily Briefing */}
      <motion.div variants={item}>
        <GlassCard className="p-4 sm:p-5 border-[#0071E3]/15">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-2xl bg-[#0071E3]/10 text-[#0071E3] flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0071E3]">
                    NYEE Daily Briefing
                  </h3>
                  <Badge variant="primary" size="sm">Live</Badge>
                </div>
                <p className="text-sm text-[#1D1D1F] mt-1 leading-relaxed">
                  {briefingText}
                </p>
              </div>
            </div>
            <SpringPressable onClick={() => setVoiceDrawerOpen(true)} className="shrink-0">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0071E3] text-white text-xs font-medium shadow-sm">
                <Mic className="w-3.5 h-3.5" />
                Ask NYEE
              </div>
            </SpringPressable>
          </div>
        </GlassCard>
      </motion.div>

      {/* Core KPI Grid */}
      <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Today's Sales"
          value={kpis.todaySalesTotal}
          isCurrency
          icon={<IndianRupee className="w-5 h-5" />}
          accent="blue"
          trend={kpis.salesGrowthPercent}
          trendLabel={`${kpis.todayBillsCount} bills`}
        />
        <StatCard
          label="Est. Profit"
          value={estimatedProfit}
          isCurrency
          icon={<TrendingUp className="w-5 h-5" />}
          accent="success"
          subtitle="Net after expenses"
        />
        <StatCard
          label="Low Stock Alerts"
          value={kpis.lowStockCount}
          icon={<AlertTriangle className="w-5 h-5" />}
          accent="warning"
          subtitle="At or below threshold"
        />
        <StatCard
          label="Pending Udhar"
          value={kpis.pendingUdharTotal}
          isCurrency
          icon={<CreditCard className="w-5 h-5" />}
          accent="critical"
          subtitle="Customer credit due"
        />
      </motion.div>

      {/* Quick Actions */}
      <motion.div variants={item} className="flex gap-2.5 flex-wrap">
        <Link href="/billing">
          <SpringPressable>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-full glass-card text-xs sm:text-sm font-medium text-[#0071E3]">
              <Plus className="w-4 h-4" />
              New Bill
            </div>
          </SpringPressable>
        </Link>
        <Link href="/inventory">
          <SpringPressable>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-full glass-card text-xs sm:text-sm font-medium text-[#248A3D]">
              <Package className="w-4 h-4" />
              Add Stock
            </div>
          </SpringPressable>
        </Link>
        <Link href="/expenses">
          <SpringPressable>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-full glass-card text-xs sm:text-sm font-medium text-[#B25000]">
              <Wallet className="w-4 h-4" />
              Record Expense
            </div>
          </SpringPressable>
        </Link>
      </motion.div>

      {/* 7-Day Trend */}
      <motion.div variants={item}>
        <GlassCard className="p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-[#1D1D1F] mb-3">
            Sales Trend (Last 7 Days)
          </h3>
          <div className="h-[200px] sm:h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesTrend}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0071E3" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#0071E3" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#6E6E73" }} />
                <YAxis
                  tick={{ fontSize: 11, fill: "#6E6E73" }}
                  tickFormatter={(v) => `₹${(Number(v) / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(value) => [
                    formatCurrency(Number(value ?? 0), { decimals: 0 }),
                    "Sales",
                  ]}
                  contentStyle={{
                    background: "rgba(255,255,255,0.92)",
                    border: "1px solid rgba(0,0,0,0.08)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#0071E3"
                  strokeWidth={2}
                  fill="url(#salesGrad)"
                  animationDuration={450}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </motion.div>

      {/* Recent Transactions & Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <motion.div variants={item}>
          <GlassCard className="p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#1D1D1F]">Recent Transactions</h3>
              <Link href="/billing" className="text-xs font-medium text-[#0071E3]">
                New Bill →
              </Link>
            </div>
            <div className="space-y-2">
              {sales.slice(0, 5).map((s) => (
                <SpringPressable key={s.id} className="w-full">
                  <div className="flex items-center justify-between py-2 px-3 rounded-xl hover:bg-black/[0.02] transition-colors w-full">
                    <div className="min-w-0 pr-2">
                      <p className="text-sm font-medium text-[#1D1D1F] truncate">
                        {s.invoiceNumber}
                      </p>
                      <p className="text-xs text-[#6E6E73] truncate">
                        {s.customerName || "Walk-in"}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold tabular-nums text-[#1D1D1F]">
                        {formatCurrency(s.grandTotal, { decimals: 0 })}
                      </p>
                      <Badge
                        variant={s.paymentMethod === "Udhar" ? "warning" : "success"}
                        size="sm"
                      >
                        {s.paymentMethod}
                      </Badge>
                    </div>
                  </div>
                </SpringPressable>
              ))}
              {sales.length === 0 && (
                <p className="text-sm text-[#6E6E73]">No sales yet today</p>
              )}
            </div>
          </GlassCard>
        </motion.div>

        <motion.div variants={item}>
          <GlassCard className="p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#1D1D1F]">Low Stock Alerts</h3>
              <Link href="/inventory" className="text-xs font-medium text-[#0071E3]">
                View Inventory →
              </Link>
            </div>
            <div className="space-y-2.5">
              {lowStockItems.slice(0, 5).map(({ product, variant }) => (
                <div
                  key={variant.id}
                  className="flex items-center justify-between py-1.5 gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1D1D1F] truncate">
                      {product.name}
                    </p>
                    <p className="text-xs text-[#6E6E73] truncate">
                      {variant.size} / {variant.color} · {variant.sku}
                    </p>
                  </div>
                  <Badge
                    variant={variant.stockQty === 0 ? "danger" : "warning"}
                    size="sm"
                  >
                    {variant.stockQty} left
                  </Badge>
                </div>
              ))}
              {lowStockItems.length === 0 && (
                <p className="text-sm text-[#6E6E73]">All stock healthy!</p>
              )}
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </motion.div>
  );
}
