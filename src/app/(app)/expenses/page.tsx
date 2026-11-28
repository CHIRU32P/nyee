"use client";

import React, { useState, useMemo } from "react";
import { useNyeeStore } from "@/lib/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassInput } from "@/components/ui/GlassInput";
import { Badge } from "@/components/ui/Badge";
import { Wallet, CheckCircle2, Plus } from "lucide-react";
import toast from "react-hot-toast";
import type { ExpenseCategory } from "@/lib/types";

const CATEGORY_LABELS: Record<ExpenseCategory, { label: string; icon: string }> = {
  chai: { label: "Chai & Snacks", icon: "🍵" },
  electricity: { label: "Electricity", icon: "⚡" },
  "staff advance": { label: "Staff Advance", icon: "👤" },
  transport: { label: "Transport", icon: "🚗" },
  tailoring: { label: "Tailoring", icon: "🧵" },
};

export default function ExpensesPage() {
  const expenses = useNyeeStore((s) => s.expenses.list);
  const addExpense = useNyeeStore((s) => s.expenses.addExpense);
  const todaySales = useNyeeStore((s) => s.sales.todaySales);
  const currentUser = useNyeeStore((s) => s.auth.currentUser);
  const saveEODReconciliation = useNyeeStore((s) => s.dashboard.saveEODReconciliation);

  const [category, setCategory] = useState<ExpenseCategory>("chai");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [actualCash, setActualCash] = useState("15000");

  const todayExpensesTotal = expenses.reduce((sum, e) => sum + e.amount, 0);

  const cashSales = useMemo(
    () =>
      todaySales
        .filter((s) => s.paymentMethod === "Cash")
        .reduce((sum, s) => sum + s.grandTotal, 0),
    [todaySales]
  );
  const upiSales = useMemo(
    () =>
      todaySales
        .filter((s) => s.paymentMethod === "UPI")
        .reduce((sum, s) => sum + s.grandTotal, 0),
    [todaySales]
  );
  const cardSales = useMemo(
    () =>
      todaySales
        .filter((s) => s.paymentMethod === "Card")
        .reduce((sum, s) => sum + s.grandTotal, 0),
    [todaySales]
  );

  const openingCash = 5000;
  const expectedCash = openingCash + cashSales - todayExpensesTotal;
  const variance = (Number(actualCash) || 0) - expectedCash;

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !Number(amount)) return;
    const today = new Date().toISOString().split("T")[0];
    addExpense({
      category,
      description: description.trim(),
      amount: Number(amount),
      paymentMode: "Cash",
      recordedBy: currentUser?.name || "Owner",
      date: today,
    });
    toast.success(`Expense of ${formatCurrency(Number(amount), { decimals: 0 })} recorded!`);
    setDescription("");
    setAmount("");
  };

  const handleCloseDay = () => {
    const today = new Date().toISOString().split("T")[0];
    saveEODReconciliation({
      date: today,
      openingCash,
      cashSales,
      upiSales,
      cardSales,
      udharSales: 0,
      udharRecoveredCash: 0,
      udharRecoveredUpi: 0,
      cashExpenses: todayExpensesTotal,
      expectedClosingCash: expectedCash,
      actualClosingCash: Number(actualCash) || 0,
      variance,
      closedBy: currentUser?.name || "Owner",
    });
    toast.success("End-of-Day Cash Drawer Reconciliation saved!");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#1D1D1F]">
          Expenses &amp; Daily Shop Closing (EOD)
        </h2>
        <p className="text-xs text-[#6E6E73]">
          Track daily petty cash expenses and reconcile your closing cash drawer
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Expense Form + List */}
        <div className="lg:col-span-2 space-y-4">
          <GlassCard className="p-5">
            <h3 className="text-sm font-semibold text-[#1D1D1F] mb-3">Quick Expense Entry</h3>
            <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="glass-input px-3 py-2 text-sm"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.icon} {v.label}
                  </option>
                ))}
              </select>
              <GlassInput
                placeholder="Description..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
              <GlassInput
                type="number"
                placeholder="Amount (₹)"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
              <GlassButton type="submit" icon={<Plus className="w-4 h-4" />}>
                Add Expense
              </GlassButton>
            </form>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#1D1D1F]">Recent Expenses</h3>
              <Badge variant="warning" size="sm">
                Total: {formatCurrency(todayExpensesTotal, { decimals: 0 })}
              </Badge>
            </div>
            <div className="space-y-2">
              {expenses.map((exp) => {
                const meta = CATEGORY_LABELS[exp.category] ?? { label: exp.category, icon: "📋" };
                return (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-[#F5F5F7]/70 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-base">{meta.icon}</span>
                      <div>
                        <p className="font-medium text-[#1D1D1F]">{exp.description}</p>
                        <p className="text-[#6E6E73]">
                          {meta.label} · {formatDate(exp.date)} · {exp.paymentMode}
                        </p>
                      </div>
                    </div>
                    <span className="font-semibold tabular-nums text-[#FF3B30]">
                      -{formatCurrency(exp.amount, { decimals: 0 })}
                    </span>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </div>

        {/* EOD Cash Drawer Reconciliation */}
        <GlassCard className="p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-[#0071E3]" />
            <h3 className="text-sm font-semibold text-[#1D1D1F]">
              EOD Cash Drawer Reconciliation
            </h3>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-[#6E6E73]">
              <span>Opening Cash</span>
              <span className="tabular-nums">{formatCurrency(openingCash, { decimals: 0 })}</span>
            </div>
            <div className="flex justify-between text-[#34C759]">
              <span>+ Cash Sales</span>
              <span className="tabular-nums">{formatCurrency(cashSales, { decimals: 0 })}</span>
            </div>
            <div className="flex justify-between text-[#FF3B30]">
              <span>- Cash Expenses</span>
              <span className="tabular-nums">
                -{formatCurrency(todayExpensesTotal, { decimals: 0 })}
              </span>
            </div>
            <div className="flex justify-between font-semibold text-[#1D1D1F] pt-2 border-t border-black/[0.06]">
              <span>Expected Cash</span>
              <span className="tabular-nums">{formatCurrency(expectedCash, { decimals: 0 })}</span>
            </div>
          </div>

          <GlassInput
            label="Actual Cash Counted (₹)"
            type="number"
            value={actualCash}
            onChange={(e) => setActualCash(e.target.value)}
          />

          <div className="flex justify-between items-center text-xs p-2.5 rounded-xl bg-[#F5F5F7]">
            <span>Drawer Difference</span>
            <span
              className={`font-bold tabular-nums ${
                variance >= 0 ? "text-[#34C759]" : "text-[#FF3B30]"
              }`}
            >
              {variance >= 0 ? "+" : ""}
              {formatCurrency(variance, { decimals: 0 })}
            </span>
          </div>

          <div className="space-y-1 text-xs text-[#6E6E73] pt-1">
            <div className="flex justify-between">
              <span>UPI Collections</span>
              <span className="tabular-nums font-medium text-[#1D1D1F]">
                {formatCurrency(upiSales, { decimals: 0 })}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Card Collections</span>
              <span className="tabular-nums font-medium text-[#1D1D1F]">
                {formatCurrency(cardSales, { decimals: 0 })}
              </span>
            </div>
          </div>

          <GlassButton
            variant="primary"
            className="w-full"
            icon={<CheckCircle2 className="w-4 h-4" />}
            onClick={handleCloseDay}
          >
            Close Day &amp; Save EOD
          </GlassButton>
        </GlassCard>
      </div>
    </div>
  );
}
