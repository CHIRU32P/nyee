"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { SpringPressable } from "@/components/ui/SpringPressable";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  MoreHorizontal,
  Truck,
  Scissors,
  Wallet,
  Zap,
  Settings,
  X,
} from "lucide-react";

const PRIMARY_TABS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/billing", label: "POS", icon: ShoppingCart },
  { href: "/inventory", label: "Stock", icon: Package },
  { href: "/customers", label: "Udhar", icon: Users },
];

const MORE_ITEMS = [
  { href: "/suppliers", label: "Suppliers & POs", icon: Truck },
  { href: "/tailoring", label: "Tailoring Jobs", icon: Scissors },
  { href: "/expenses", label: "Expenses & EOD", icon: Wallet },
  { href: "/automation", label: "Automation", icon: Zap },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function MobileNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  const isMoreActive = MORE_ITEMS.some(
    (item) => pathname === item.href || pathname.startsWith(item.href + "/")
  );

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 glass-panel border-t border-black/[0.08] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-5 items-center gap-1">
          {PRIMARY_TABS.map((tab) => {
            const active =
              pathname === tab.href || pathname.startsWith(tab.href + "/");
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                onClick={() => setMoreOpen(false)}
              >
                <SpringPressable className="w-full">
                  <div
                    className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors w-full min-h-[44px] ${
                      active ? "text-[#0071E3]" : "text-[#6E6E73]"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[10px] font-medium mt-0.5">
                      {tab.label}
                    </span>
                  </div>
                </SpringPressable>
              </Link>
            );
          })}

          <SpringPressable
            onClick={() => setMoreOpen((v) => !v)}
            className="w-full"
          >
            <div
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors w-full min-h-[44px] ${
                moreOpen || isMoreActive ? "text-[#0071E3]" : "text-[#6E6E73]"
              }`}
            >
              <MoreHorizontal className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-0.5">More</span>
            </div>
          </SpringPressable>
        </div>
      </nav>

      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMoreOpen(false)}
              className="md:hidden fixed inset-0 z-30 bg-black/20 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: "100%", opacity: 0.8 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0.8 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="md:hidden fixed bottom-0 inset-x-0 z-40 glass-modal rounded-t-3xl p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-[#1D1D1F]">
                  More Modules
                </span>
                <SpringPressable onClick={() => setMoreOpen(false)}>
                  <div className="w-8 h-8 rounded-full bg-black/[0.05] flex items-center justify-center text-[#6E6E73]">
                    <X className="w-4 h-4" />
                  </div>
                </SpringPressable>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {MORE_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active =
                    pathname === item.href ||
                    pathname.startsWith(item.href + "/");
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMoreOpen(false)}
                    >
                      <SpringPressable className="w-full">
                        <div
                          className={`flex items-center gap-2.5 p-3 rounded-2xl border transition-colors w-full min-h-[48px] ${
                            active
                              ? "bg-[#0071E3]/10 border-[#0071E3]/25 text-[#0071E3]"
                              : "bg-white/70 border-black/[0.06] text-[#1D1D1F]"
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="text-xs font-medium">{item.label}</span>
                        </div>
                      </SpringPressable>
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
