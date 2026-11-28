"use client";

import React, { useState } from "react";
import { useNyeeStore } from "@/lib/store";
import { formatCurrency, formatDate, generateUPILink, generateWhatsAppLink } from "@/lib/utils";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassModal } from "@/components/ui/GlassModal";
import { GlassInput } from "@/components/ui/GlassInput";
import { SpringPressable } from "@/components/ui/SpringPressable";
import { Badge } from "@/components/ui/Badge";
import { Search, Users, Phone, MessageCircle, IndianRupee } from "lucide-react";
import toast from "react-hot-toast";

export default function CustomersPage() {
  const customers = useNyeeStore((s) => s.customers.list);
  const addCustomer = useNyeeStore((s) => s.customers.addCustomer);
  const recordUdharPayment = useNyeeStore((s) => s.customers.recordUdharPayment);
  const udharTransactions = useNyeeStore((s) => s.customers.udharTransactions);
  const sales = useNyeeStore((s) => s.sales.history);
  const shop = useNyeeStore((s) => s.auth.currentShop);

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("500");

  const filtered = customers.filter(
    (c) =>
      !search ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search)
  );

  const selectedCustomer = customers.find((c) => c.id === selectedId);
  const customerSales = selectedCustomer
    ? sales.filter((s) => s.customer_id === selectedCustomer.id)
    : [];
  const customerUdhar = selectedCustomer
    ? udharTransactions.filter((u) => u.customer_id === selectedCustomer.id)
    : [];

  const sendWhatsAppReminder = (name: string, phone: string, amount: number) => {
    const upiLink = generateUPILink(shop.upi_id, amount, `Udhar Payment - ${name}`, shop.name);
    const msg = `Namaste ${name}! Gentle reminder from ${shop.name}. Your pending Udhar balance is ${formatCurrency(amount, { decimals: 0 })}. Pay via UPI: ${upiLink} 🙏`;
    window.open(generateWhatsAppLink(phone, msg), "_blank");
  };

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    addCustomer({
      name: newName.trim(),
      phone: newPhone.trim(),
      udharBalance: 0,
      creditLimit: 10000,
    });
    toast.success(`Customer ${newName} added!`);
    setNewName("");
    setNewPhone("");
    setShowAddModal(false);
  };

  const handleRecordPayment = () => {
    if (!selectedCustomer) return;
    const amt = Math.min(selectedCustomer.udharBalance, Number(paymentAmount) || 0);
    if (amt <= 0) return;
    recordUdharPayment(selectedCustomer.id, amt, "Cash", "Manual collection");
    toast.success(`Recorded ${formatCurrency(amt, { decimals: 0 })} payment`);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[#1D1D1F]">Customers &amp; Udhar Ledger</h2>
          <p className="text-xs text-[#6E6E73]">
            {customers.length} customers · Total pending Udhar{" "}
            {formatCurrency(
              customers.reduce((s, c) => s + c.udharBalance, 0),
              { decimals: 0 }
            )}
          </p>
        </div>
        <GlassButton icon={<Users className="w-4 h-4" />} onClick={() => setShowAddModal(true)}>
          Add Customer
        </GlassButton>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6E6E73]" />
        <input
          type="text"
          placeholder="Search by name or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="glass-input w-full pl-10 pr-4 py-2.5 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((customer) => (
          <SpringPressable
            key={customer.id}
            onClick={() => {
              setSelectedId(customer.id);
              setPaymentAmount(String(customer.udharBalance || 500));
            }}
            className="w-full"
          >
            <GlassCard className="p-4 w-full hover:border-[#0071E3]/25 transition-colors">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-sm font-semibold text-[#1D1D1F]">{customer.name}</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Phone className="w-3 h-3 text-[#6E6E73]" />
                    <p className="text-xs text-[#6E6E73]">{customer.phone}</p>
                  </div>
                </div>
                {customer.udharBalance > 0 && (
                  <Badge variant="danger" size="sm">
                    {formatCurrency(customer.udharBalance, { decimals: 0 })}
                  </Badge>
                )}
              </div>
              <div className="flex items-center justify-between text-xs text-[#6E6E73]">
                <span>Purchases: {formatCurrency(customer.totalSpent, { decimals: 0 })}</span>
                <span>⭐ {customer.loyaltyPoints} pts</span>
              </div>
            </GlassCard>
          </SpringPressable>
        ))}
      </div>

      <GlassModal
        isOpen={!!selectedId}
        onClose={() => setSelectedId(null)}
        title={selectedCustomer?.name || "Customer Details"}
        size="lg"
      >
        {selectedCustomer && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div>
                <p className="text-[#6E6E73] text-xs">Phone</p>
                <p className="font-medium">{selectedCustomer.phone}</p>
              </div>
              <div>
                <p className="text-[#6E6E73] text-xs">Loyalty Points</p>
                <p className="font-medium">{selectedCustomer.loyaltyPoints}</p>
              </div>
              <div>
                <p className="text-[#6E6E73] text-xs">Total Purchases</p>
                <p className="font-medium tabular-nums">
                  {formatCurrency(selectedCustomer.totalSpent, { decimals: 0 })}
                </p>
              </div>
              <div>
                <p className="text-[#6E6E73] text-xs">Udhar Balance</p>
                <p
                  className={`font-semibold tabular-nums ${
                    selectedCustomer.udharBalance > 0 ? "text-[#FF3B30]" : "text-[#34C759]"
                  }`}
                >
                  {formatCurrency(selectedCustomer.udharBalance, { decimals: 0 })}
                </p>
              </div>
            </div>

            {selectedCustomer.udharBalance > 0 && (
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-[#FF3B30]/[0.04] border border-[#FF3B30]/15">
                <input
                  type="number"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="glass-input w-28 px-2.5 py-1.5 text-xs tabular-nums"
                />
                <GlassButton
                  variant="success"
                  size="sm"
                  icon={<IndianRupee className="w-3.5 h-3.5" />}
                  onClick={handleRecordPayment}
                >
                  Record Payment
                </GlassButton>
                <GlassButton
                  variant="secondary"
                  size="sm"
                  icon={<MessageCircle className="w-3.5 h-3.5" />}
                  onClick={() =>
                    sendWhatsAppReminder(
                      selectedCustomer.name,
                      selectedCustomer.phone,
                      selectedCustomer.udharBalance
                    )
                  }
                >
                  WhatsApp Reminder
                </GlassButton>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-semibold text-[#6E6E73] uppercase tracking-wider mb-2">
                  Purchase History
                </h4>
                <div className="space-y-2 max-h-52 overflow-y-auto">
                  {customerSales.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between py-2 px-3 rounded-xl bg-[#F5F5F7]/70"
                    >
                      <div>
                        <p className="text-xs font-medium">{s.invoiceNumber}</p>
                        <p className="text-[10px] text-[#6E6E73]">{formatDate(s.created_at)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold tabular-nums">
                          {formatCurrency(s.grandTotal, { decimals: 0 })}
                        </p>
                        <Badge variant={s.paymentMethod === "Udhar" ? "warning" : "neutral"} size="sm">
                          {s.paymentMethod}
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {customerSales.length === 0 && (
                    <p className="text-xs text-[#6E6E73] py-4">No purchase history</p>
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-[#6E6E73] uppercase tracking-wider mb-2">
                  Udhar Ledger
                </h4>
                <div className="space-y-2 max-h-52 overflow-y-auto">
                  {customerUdhar.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between py-2 px-3 rounded-xl bg-[#F5F5F7]/70"
                    >
                      <div>
                        <p className="text-xs font-medium capitalize">{u.type}</p>
                        <p className="text-[10px] text-[#6E6E73]">{u.note || formatDate(u.created_at)}</p>
                      </div>
                      <span
                        className={`text-xs font-semibold tabular-nums ${
                          u.type === "payment" ? "text-[#34C759]" : "text-[#FF3B30]"
                        }`}
                      >
                        {u.type === "payment" ? "-" : "+"}
                        {formatCurrency(u.amount, { decimals: 0 })}
                      </span>
                    </div>
                  ))}
                  {customerUdhar.length === 0 && (
                    <p className="text-xs text-[#6E6E73] py-4">No udhar transactions</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </GlassModal>

      <GlassModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Customer"
        size="sm"
      >
        <form onSubmit={handleAddCustomer} className="space-y-3">
          <GlassInput
            label="Full Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g., Ramesh Babu"
            required
          />
          <GlassInput
            label="Phone Number"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="+91 98480 12345"
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton variant="secondary" onClick={() => setShowAddModal(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary">
              Save Customer
            </GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
