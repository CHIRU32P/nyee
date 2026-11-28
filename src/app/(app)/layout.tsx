"use client";

import { AppShell } from "@/components/layout/AppShell";
import { NyeeToaster } from "@/components/ui/Toast";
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
  return (
    <>
      <NyeeToaster />
      <AppShell>{children}</AppShell>
      <VoiceOrb />
      <VoiceDrawer />
    </>
  );
}
