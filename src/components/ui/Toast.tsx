"use client";

import React from "react";
import toast, { Toaster } from "react-hot-toast";

export function NyeeToaster() {
  return (
    <Toaster
      position="top-right"
      gutter={10}
      toastOptions={{
        duration: 3500,
        style: {
          background: "rgba(255, 255, 255, 0.88)",
          backdropFilter: "blur(24px) saturate(180%)",
          WebkitBackdropFilter: "blur(24px) saturate(180%)",
          color: "#1D1D1F",
          border: "1px solid rgba(255, 255, 255, 0.75)",
          boxShadow:
            "0 12px 32px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
          borderRadius: "16px",
          padding: "12px 16px",
          fontSize: "13px",
          fontWeight: 500,
        },
        success: {
          iconTheme: {
            primary: "#34C759",
            secondary: "#FFFFFF",
          },
        },
        error: {
          iconTheme: {
            primary: "#FF3B30",
            secondary: "#FFFFFF",
          },
        },
      }}
    />
  );
}

export const nyeeToast = {
  success: (message: string) => toast.success(message),
  error: (message: string) => toast.error(message),
  info: (message: string) =>
    toast(message, {
      icon: "✨",
    }),
  loading: (message: string) => toast.loading(message),
  dismiss: (id?: string) => toast.dismiss(id),
};

export { toast };
