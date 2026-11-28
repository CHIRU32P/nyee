"use client";

import React from "react";
import { cn } from "@/lib/utils";

export function GlassSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-xl bg-black/[0.06] backdrop-blur-sm",
        className
      )}
    />
  );
}
