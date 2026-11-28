"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { AppShell } from "@/components/layout/AppShell";
import { NyeeToaster } from "@/components/ui/Toast";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { fetchAllShopDataFromSupabase } from "@/lib/supabase/sync";
import { useNyeeStore } from "@/lib/store";
import dynamic from "next/dynamic";

const VoiceOrb = dynamic(
  () => import("@/components/voice/VoiceOrb").then((m) => ({ default: m.VoiceOrb })),
  { ssr: false }
);
const VoiceDrawer = dynamic(
  () => import("@/components/voice/VoiceDrawer").then((m) => ({ default: m.VoiceDrawer })),
  { ssr: false }
);

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const hydrateFromSupabase = useNyeeStore((s) => s.hydrateFromSupabase);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let cancelled = false;
    const sync = async () => {
      const res = await fetchAllShopDataFromSupabase();
      if (cancelled) return;
      if (!res.authenticated) {
        router.replace("/login");
        return;
      }
      if (res.needsOnboarding) {
        router.replace("/login?onboarding=1");
        return;
      }
      if (res.data) {
        hydrateFromSupabase(res.data);
      }
    };

    void sync();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        router.replace("/login");
      } else if (event === "SIGNED_IN") {
        void sync();
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [hydrateFromSupabase, router]);

  return (
    <MotionConfig reducedMotion="user">
      <NyeeToaster />
      <AppShell>{children}</AppShell>
      <VoiceOrb />
      <VoiceDrawer />
    </MotionConfig>
  );
}
