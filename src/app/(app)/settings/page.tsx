"use client";

import React, { useState } from "react";
import { useNyeeStore } from "@/lib/store";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassInput } from "@/components/ui/GlassInput";
import { SpringPressable } from "@/components/ui/SpringPressable";
import { Badge } from "@/components/ui/Badge";
import { Store, Users, Mic, Save } from "lucide-react";
import toast from "react-hot-toast";

export default function SettingsPage() {
  const shop = useNyeeStore((s) => s.auth.currentShop);
  const users = useNyeeStore((s) => s.auth.users);
  const currentUser = useNyeeStore((s) => s.auth.currentUser);
  const switchRole = useNyeeStore((s) => s.auth.switchRole);
  const updateShop = useNyeeStore((s) => s.auth.updateShop);
  const voiceLanguage = useNyeeStore((s) => s.voiceLanguage);
  const setVoiceLanguage = useNyeeStore((s) => s.setVoiceLanguage);
  const voiceAutoExecute = useNyeeStore((s) => s.voiceAutoExecute);
  const setVoiceAutoExecute = useNyeeStore((s) => s.setVoiceAutoExecute);

  const [shopName, setShopName] = useState(shop.name);
  const [address, setAddress] = useState(shop.address);
  const [gstin, setGstin] = useState(shop.gstin);
  const [upiId, setUpiId] = useState(shop.upi_id);
  const [phone, setPhone] = useState(shop.phone);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateShop({
      name: shopName.trim() || shop.name,
      address: address.trim() || shop.address,
      gstin: gstin.trim() || shop.gstin,
      upi_id: upiId.trim() || shop.upi_id,
      phone: phone.trim() || shop.phone,
    });
    toast.success("Shop settings saved!");
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-semibold text-[#1D1D1F]">Settings &amp; Shop Profile</h2>
        <p className="text-xs text-[#6E6E73]">
          Manage GSTIN, UPI QR configuration, staff roles, and NYEE Voice preferences
        </p>
      </div>

      <GlassCard className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <Store className="w-4 h-4 text-[#0071E3]" />
          <h3 className="text-sm font-semibold text-[#1D1D1F]">Shop Profile</h3>
        </div>
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <GlassInput
              label="Shop Name"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
            />
            <GlassInput
              label="Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <GlassInput
            label="Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <GlassInput
              label="GSTIN"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
            />
            <GlassInput
              label="UPI ID (for dynamic QR)"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
            />
          </div>
          <div className="flex justify-end pt-2">
            <GlassButton type="submit" icon={<Save className="w-4 h-4" />}>
              Save Profile
            </GlassButton>
          </div>
        </form>
      </GlassCard>

      <GlassCard className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-4 h-4 text-[#0071E3]" />
          <h3 className="text-sm font-semibold text-[#1D1D1F]">
            Role-Based Access Control (Switch Active Role)
          </h3>
        </div>
        <div className="space-y-2.5">
          {users.map((u) => {
            const isCurrent = currentUser?.id === u.id;
            return (
              <div
                key={u.id}
                className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-[#F5F5F7]/70"
              >
                <div>
                  <p className="text-sm font-medium text-[#1D1D1F]">{u.name}</p>
                  <p className="text-xs text-[#6E6E73]">
                    {u.email} · {u.phone}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={isCurrent ? "primary" : "neutral"} size="sm">
                    {u.role}
                  </Badge>
                  {!isCurrent && (
                    <SpringPressable
                      onClick={() => {
                        switchRole(u.role);
                        toast.success(`Switched active user to ${u.name} (${u.role})`);
                      }}
                    >
                      <span className="text-xs font-medium text-[#0071E3] px-2.5 py-1 rounded-lg bg-[#0071E3]/10">
                        Switch
                      </span>
                    </SpringPressable>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>

      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Mic className="w-4 h-4 text-[#5856D6]" />
          <h3 className="text-sm font-semibold text-[#1D1D1F]">NYEE Voice Assistant</h3>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#1D1D1F]">Preferred Recognition Language</p>
            <p className="text-xs text-[#6E6E73]">
              Supports Indian English (en-IN) and Telugu (te-IN)
            </p>
          </div>
          <div className="flex gap-2">
            {(["en-IN", "te-IN"] as const).map((lang) => (
              <SpringPressable key={lang} onClick={() => setVoiceLanguage(lang)}>
                <div
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium ${voiceLanguage === lang
                      ? "bg-[#0071E3] text-white"
                      : "bg-[#F5F5F7] text-[#6E6E73]"
                    }`}
                >
                  {lang === "en-IN" ? "English (IN)" : "తెలుగు (te-IN)"}
                </div>
              </SpringPressable>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-black/[0.06]">
          <div>
            <p className="text-sm font-medium text-[#1D1D1F]">Automatic Command Execution</p>
            <p className="text-xs text-[#6E6E73]">
              Execute clear, validated commands immediately with an Undo option (turn off for manual confirmation cards)
            </p>
          </div>
          <SpringPressable onClick={() => setVoiceAutoExecute(!voiceAutoExecute)}>
            <div
              className={`px-3 py-1.5 rounded-xl text-xs font-medium ${voiceAutoExecute
                  ? "bg-[#34C759]/15 text-[#248A3D]"
                  : "bg-[#F5F5F7] text-[#6E6E73]"
                }`}
            >
              {voiceAutoExecute ? "Auto-Execute ON" : "Manual Confirm"}
            </div>
          </SpringPressable>
        </div>
      </GlassCard>
    </div>
  );
}
