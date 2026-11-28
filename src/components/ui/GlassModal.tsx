"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { SpringPressable } from "./SpringPressable";
import { cn } from "@/lib/utils";

export interface GlassModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const MODAL_SIZES: Record<NonNullable<GlassModalProps["size"]>, string> = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

export function GlassModal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "md",
  className,
}: GlassModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={title ?? "Modal dialog"}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/20 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{
              type: "spring",
              stiffness: 420,
              damping: 32,
              mass: 0.85,
            }}
            className={cn(
              "relative z-10 w-full glass-modal rounded-3xl overflow-hidden flex flex-col max-h-[88vh]",
              MODAL_SIZES[size],
              className
            )}
          >
            {(title || subtitle) && (
              <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-black/[0.08]">
                <div className="min-w-0">
                  {title && (
                    <h2 className="text-[17px] font-semibold text-[#1D1D1F] tracking-[-0.02em]">
                      {title}
                    </h2>
                  )}
                  {subtitle && (
                    <p className="text-xs text-[#6E6E73] mt-0.5">{subtitle}</p>
                  )}
                </div>
                <SpringPressable
                  as="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full bg-[#F5F5F7] hover:bg-black/[0.08] flex items-center justify-center text-[#6E6E73] hover:text-[#1D1D1F] transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </SpringPressable>
              </div>
            )}

            {!title && !subtitle && (
              <div className="absolute top-4 right-4 z-10">
                <SpringPressable
                  as="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full bg-[#F5F5F7] hover:bg-black/[0.08] flex items-center justify-center text-[#6E6E73] hover:text-[#1D1D1F] transition-colors"
                >
                  <X className="w-4 h-4" />
                </SpringPressable>
              </div>
            )}

            <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>

            {footer && (
              <div className="px-6 py-4 bg-[#F5F5F7]/70 border-t border-black/[0.08] flex items-center justify-end gap-2.5">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
