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
  Receipt,
  AlertTriangle,
  CreditCard,
  Plus,
  Package,
  Mic,
  Wallet,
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
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } },
};

export default function DashboardPage() {
  const products = useNyeeStore((s) => s.products.list);
  const sales = useNyeeStore((s) => s.sales.history);
  const todaySales = useNyeeStore((s) => s.sales.todaySales);
  const customers = useNyeeStore((s) => s.customers.list);
  const lowStockItems = useNyeeStore((s) => s.inventory.lowStockItems);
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

  const topCategories = useMemo(() => {
    const catMap = new Map<string, number>();
    sales.forEach((s) =>
      s.items.forEach((i) => {
        const cat = products.find((p) => p.id === i.product_id)?.category || "Other";
        catMap.set(cat, (catMap.get(cat) || 0) + i.lineTotal);
      })
    );
    return Array.from(catMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [sales, products]);

  const topUdharCustomers = useMemo(() => {
    return [...customers]
      .filter((c) => c.udharBalance > 0)
      .sort((a, b) => b.udharBalance - a.udharBalance)
      .slice(0, 4);
  }, [customers]);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          label="Today's Sales"
          value={formatCurrency(kpis.todaySalesTotal, { decimals: 0 })}
          icon={<IndianRupee className="w-5 h-5" />}
          accent="blue"
          trend={kpis.salesGrowthPercent}
          trendLabel="vs yesterday"
        />
        <StatCard
          label="Est. Profit"
          value={formatCurrency(estimatedProfit, { decimals: 0 })}
          icon={<TrendingUp className="w-5 h-5" />}
          accent="success"
        />
        <StatCard
          label="Bills Today"
          value={String(kpis.todayBillsCount)}
          icon={<Receipt className="w-5 h-5" />}
          accent="neutral"
        />
        <StatCard
          label="Low Stock Alerts"
          value={String(kpis.lowStockCount)}
          icon={<AlertTriangle className="w-5 h-5" />}
          accent="warning"
        />
        <StatCard
          label="Pending Udhar"
          value={formatCurrency(kpis.pendingUdharTotal, { decimals: 0 })}
          icon={<CreditCard className="w-5 h-5" />}
          accent="critical"
        />
      </motion.div>

      <motion.div variants={item} className="flex gap-3 flex-wrap">
        <Link href="/billing">
          <SpringPressable>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-full glass-card text-sm font-medium text-[#0071E3]">
              <Plus className="w-4 h-4" />
              New Bill
            </div>
          </SpringPressable>
        </Link>
        <Link href="/inventory">
          <SpringPressable>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-full glass-card text-sm font-medium text-[#34C759]">
              <Package className="w-4 h-4" />
              Add Stock
            </div>
          </SpringPressable>
        </Link>
        <SpringPressable onClick={() => setVoiceDrawerOpen(true)}>
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-full glass-card text-sm font-medium text-[#5856D6]">
            <Mic className="w-4 h-4" />
            Ask NYEE Voice
          </div>
        </SpringPressable>
        <Link href="/expenses">
          <SpringPressable>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-full glass-card text-sm font-medium text-[#FF9F0A]">
              <Wallet className="w-4 h-4" />
              Record Expense
            </div>
          </SpringPressable>
        </Link>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div variants={item} className="lg:col-span-2">
          <GlassCard className="p-5">
            <h3 className="text-sm font-semibold text-[#1D1D1F] mb-4">
              Sales Trend (Last 7 Days)
            </h3>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesTrend}>
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0071E3" stopOpacity={0.22} />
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
                    formatter={(value) => [formatCurrency(Number(value ?? 0), { decimals: 0 }), "Sales"]}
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
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </motion.div>

        <motion.div variants={item}>
          <GlassCard className="p-5 h-full">
            <h3 className="text-sm font-semibold text-[#1D1D1F] mb-4">Top Categories</h3>
            <div className="space-y-3">
              {topCategories.map(([cat, rev]) => (
                <div key={cat} className="flex items-center justify-between py-1">
                  <span className="text-sm text-[#1D1D1F] font-medium">{cat}</span>
                  <span className="text-sm font-semibold tabular-nums text-[#0071E3]">
                    {formatCurrency(rev, { decimals: 0 })}
                  </span>
                </div>
              ))}
              {topCategories.length === 0 && (
                <p className="text-sm text-[#6E6E73]">No sales data yet</p>
              )}
            </div>
            <div className="mt-6 pt-4 border-t border-black/[0.06]">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E6E73] mb-3">
                Top Pending Udhar
              </h4>
              <div className="space-y-2">
                {topUdharCustomers.map((c) => (
                  <div key={c.id} className="flex items-center justify-between text-xs">
                    <span className="text-[#1D1D1F] truncate pr-2">{c.name}</span>
                    <span className="font-semibold tabular-nums text-[#FF3B30]">
                      {formatCurrency(c.udharBalance, { decimals: 0 })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={item}>
          <GlassCard className="p-5">
            <h3 className="text-sm font-semibold text-[#1D1D1F] mb-4">Recent Sales</h3>
            <div className="space-y-2">
              {sales.slice(0, 5).map((s) => (
                <SpringPressable key={s.id} className="w-full">
                  <div className="flex items-center justify-between py-2 px-3 rounded-xl hover:bg-black/[0.02] transition-colors w-full">
                    <div>
                      <p className="text-sm font-medium text-[#1D1D1F]">{s.invoiceNumber}</p>
                      <p className="text-xs text-[#6E6E73]">{s.customerName || "Walk-in"}</p>
                    </div>
                    <div className="text-right">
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
          <GlassCard className="p-5">
            <h3 className="text-sm font-semibold text-[#1D1D1F] mb-4">Low Stock Alerts</h3>
            <div className="space-y-3">
              {lowStockItems.slice(0, 5).map(({ product, variant }) => (
                <div key={variant.id} className="flex items-center justify-between py-1.5">
                  <div>
                    <p className="text-sm font-medium text-[#1D1D1F]">{product.name}</p>
                    <p className="text-xs text-[#6E6E73]">
                      {variant.size} / {variant.color} · {variant.sku}
                    </p>
                  </div>
                  <Badge variant={variant.stockQty === 0 ? "danger" : "warning"} size="sm">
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
