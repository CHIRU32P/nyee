"use client";

import React, { useState } from "react";
import { useNyeeStore } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassModal } from "@/components/ui/GlassModal";
import { GlassInput } from "@/components/ui/GlassInput";
import { SpringPressable } from "@/components/ui/SpringPressable";
import { Badge } from "@/components/ui/Badge";
import { Scissors, Plus, Clock, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import type { TailoringJobStatus, TailoringJobType } from "@/lib/types";

const STATUS_TABS: ("All" | TailoringJobStatus)[] = ["All", "Pending", "Ready", "Delivered"];

const NEXT_STATUS: Record<TailoringJobStatus, TailoringJobStatus> = {
  Pending: "Ready",
  Ready: "Delivered",
  Delivered: "Pending",
};

export default function TailoringPage() {
  const jobs = useNyeeStore((s) => s.tailoring.jobs);
  const addJob = useNyeeStore((s) => s.tailoring.addJob);
  const updateJobStatus = useNyeeStore((s) => s.tailoring.updateJobStatus);

  const [statusFilter, setStatusFilter] = useState<"All" | TailoringJobStatus>("All");
  const [showModal, setShowModal] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [garment, setGarment] = useState("");
  const [jobType, setJobType] = useState<TailoringJobType>("fall-pico");
  const [tailorName, setTailorName] = useState("Master Raju");
  const [charges, setCharges] = useState("250");
  const [dueDate, setDueDate] = useState("2026-11-26");

  const filtered = jobs.filter(
    (j) => statusFilter === "All" || j.status === statusFilter
  );

  const dueToday = jobs.filter(
    (j) => j.status === "Pending" && j.dueDate <= "2026-11-25"
  );

  const handleAddJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !garment.trim()) return;
    addJob({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim() || "+91 98480 00000",
      garmentDescription: garment.trim(),
      type: jobType,
      status: "Pending",
      tailorName,
      charges: Number(charges) || 0,
      advancePaid: 0,
      dueDate,
    });
    toast.success("Tailoring job created!");
    setCustomerName("");
    setGarment("");
    setShowModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#1D1D1F]">
            Tailoring, Alteration &amp; Fall-Pico Tracker
          </h2>
          <p className="text-xs text-[#6E6E73]">
            {jobs.filter((j) => j.status === "Pending").length} pending ·{" "}
            {jobs.filter((j) => j.status === "Ready").length} ready for pickup
          </p>
        </div>
        <GlassButton icon={<Plus className="w-4 h-4" />} onClick={() => setShowModal(true)}>
          Add Tailoring Job
        </GlassButton>
      </div>

      {dueToday.length > 0 && (
        <GlassCard className="p-4 border-[#FF9F0A]/30 bg-[#FF9F0A]/[0.05]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#A65300] mb-2">
            <Clock className="w-4 h-4 text-[#FF9F0A]" />
            Due Today / Overdue ({dueToday.length} jobs)
          </div>
          <div className="flex gap-2 flex-wrap">
            {dueToday.map((j) => (
              <Badge key={j.id} variant="warning" size="sm">
                {j.ticketNumber} · {j.customerName} ({j.type})
              </Badge>
            ))}
          </div>
        </GlassCard>
      )}

      <div className="flex gap-2">
        {STATUS_TABS.map((tab) => (
          <SpringPressable key={tab} onClick={() => setStatusFilter(tab)}>
            <div
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-all ${
                statusFilter === tab
                  ? "bg-[#0071E3] text-white"
                  : "bg-white/70 text-[#6E6E73] border border-black/[0.08]"
              }`}
            >
              {tab}
            </div>
          </SpringPressable>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((job) => (
          <GlassCard key={job.id} className="p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#5856D6]/10 flex items-center justify-center">
                  <Scissors className="w-4 h-4 text-[#5856D6]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1D1D1F]">
                    {job.customerName}{" "}
                    <span className="text-xs font-normal text-[#6E6E73]">
                      ({job.ticketNumber})
                    </span>
                  </p>
                  <p className="text-xs text-[#6E6E73]">{job.garmentDescription}</p>
                </div>
              </div>
              <Badge
                variant={
                  job.status === "Delivered"
                    ? "primary"
                    : job.status === "Ready"
                      ? "success"
                      : "warning"
                }
                size="sm"
              >
                {job.status}
              </Badge>
            </div>

            <div className="flex items-center justify-between text-xs text-[#6E6E73] pt-1 border-t border-black/[0.05]">
              <span>
                Type: <strong className="text-[#1D1D1F]">{job.type}</strong> · Tailor:{" "}
                {job.tailorName}
              </span>
              <span className="tabular-nums font-medium text-[#1D1D1F]">
                Due {job.dueDate} · {formatCurrency(job.charges, { decimals: 0 })}
              </span>
            </div>

            <div className="flex justify-end">
              <SpringPressable
                onClick={() => {
                  const next = NEXT_STATUS[job.status];
                  updateJobStatus(job.id, next);
                  toast.success(`${job.ticketNumber} marked as ${next}`);
                }}
              >
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0071E3]/10 text-[#0071E3] text-xs font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mark as {NEXT_STATUS[job.status]}
                </div>
              </SpringPressable>
            </div>
          </GlassCard>
        ))}
      </div>

      <GlassModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="New Tailoring / Alteration Job"
        size="md"
      >
        <form onSubmit={handleAddJob} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <GlassInput
              label="Customer Name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              required
            />
            <GlassInput
              label="Phone"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
            />
          </div>
          <GlassInput
            label="Garment & Work Description"
            value={garment}
            onChange={(e) => setGarment(e.target.value)}
            placeholder="e.g., Uppada Silk Saree Fall & Pico"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6E6E73] mb-1">Job Type</label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value as TailoringJobType)}
                className="glass-input w-full px-3 py-2 text-sm"
              >
                <option value="fall-pico">Saree Fall &amp; Pico</option>
                <option value="hemming">Pant Hemming</option>
                <option value="fitting">Shirt / Kurti Fitting</option>
                <option value="maggam">Maggam / Blouse Work</option>
              </select>
            </div>
            <GlassInput
              label="Tailor Assigned"
              value={tailorName}
              onChange={(e) => setTailorName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <GlassInput
              label="Charges (₹)"
              type="number"
              value={charges}
              onChange={(e) => setCharges(e.target.value)}
            />
            <GlassInput
              label="Due Date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary">
              Create Job
            </GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
