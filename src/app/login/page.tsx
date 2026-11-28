"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassInput } from "@/components/ui/GlassInput";
import { Badge } from "@/components/ui/Badge";
import { Store, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();

  const [mode, setMode] = useState<"signin" | "signup" | "onboarding">(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("onboarding") === "1") return "onboarding";
    }
    return "signin";
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [shopName, setShopName] = useState("");
  const [businessType, setBusinessType] = useState("general_retail");
  const [phone, setPhone] = useState("");
  const [upiId, setUpiId] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      toast.error("Supabase env vars are not configured yet.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Signed in!");
        router.push("/dashboard");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (data.session) {
          setMode("onboarding");
          toast.success("Account created! Now set up your shop.");
        } else {
          toast.success("Check your email to confirm your account, then sign in.");
          setMode("signin");
        }
      } else {
        const { error } = await supabase.rpc("create_shop_and_owner", {
          p_shop_name: shopName.trim(),
          p_business_type: businessType,
          p_owner_name: ownerName.trim() || "Owner",
          p_owner_email: email || null,
          p_phone: phone.trim() || null,
          p_upi_id: upiId.trim() || null,
        });
        if (error) throw error;
        toast.success("Shop created! Opening dashboard...");
        router.push("/dashboard");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center p-4">
      <GlassCard className="w-full max-w-md p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0071E3] flex items-center justify-center">
              <Store className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#1D1D1F]">NYEE</h1>
              <p className="text-xs text-[#6E6E73]">AI Shop Operating System</p>
            </div>
          </div>
          <Badge variant={configured ? "success" : "warning"} size="sm">
            {configured ? "Supabase Ready" : "Local Demo Mode"}
          </Badge>
        </div>

        {mode !== "onboarding" && (
          <div className="flex gap-2 p-1 rounded-xl bg-black/[0.04]">
            {(["signin", "signup"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  mode === m ? "bg-white text-[#1D1D1F] shadow-xs" : "text-[#6E6E73]"
                }`}
              >
                {m === "signin" ? "Sign In" : "Create Account"}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-3">
          {mode === "onboarding" ? (
            <>
              <GlassInput
                label="Shop Name"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g., Sri Lakshmi Supermart"
                required
              />
              <div>
                <label className="block text-xs font-medium text-[#6E6E73] mb-1">
                  Shop Type
                </label>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className="glass-input w-full px-3 py-2 text-sm"
                >
                  <option value="general_retail">General Retail / Kirana</option>
                  <option value="apparel">Apparel, Sarees &amp; Footwear</option>
                  <option value="electronics">Electronics &amp; Mobile</option>
                  <option value="pharmacy">Pharmacy / Wellness</option>
                  <option value="cafe">Cafe &amp; Bakery</option>
                </select>
              </div>
              <GlassInput
                label="Owner Name"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Your full name"
                required
              />
              <GlassInput
                label="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98480 12345"
              />
              <GlassInput
                label="UPI ID (Optional)"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="yourshop@okicici"
              />
            </>
          ) : (
            <>
              <GlassInput
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@yourshop.in"
                required
              />
              <GlassInput
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </>
          )}

          <GlassButton
            type="submit"
            variant="primary"
            className="w-full"
            loading={loading}
            disabled={!configured}
          >
            {mode === "signin"
              ? "Sign in with Supabase"
              : mode === "signup"
                ? "Create Account"
                : "Create Shop & Continue"}
          </GlassButton>
        </form>

        {!configured && (
          <div className="pt-3 border-t border-black/[0.06] flex items-center justify-between">
            <span className="text-xs text-[#6E6E73]">Supabase env vars not set</span>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0071E3]"
            >
              Open Local Demo <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
