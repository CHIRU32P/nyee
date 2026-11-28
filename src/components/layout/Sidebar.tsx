"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { SpringPressable } from "@/components/ui/SpringPressable";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Truck,
  Scissors,
  Wallet,
  Zap,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/inventory", label: "Inventory", icon: Package },
  { href: "/billing", label: "Billing / POS", icon: ShoppingCart },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/suppliers", label: "Suppliers", icon: Truck },
  { href: "/tailoring", label: "Tailoring", icon: Scissors },
  { href: "/expenses", label: "Expenses", icon: Wallet },
  { href: "/automation", label: "Automation", icon: Zap },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 240 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className="glass-sidebar hidden md:flex h-screen flex-col py-4 relative z-20 shrink-0"
    >
      {/* Brand */}
      <div className="px-4 mb-6 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#0071E3] flex items-center justify-center shrink-0">
          <span className="text-white font-bold text-sm">N</span>
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
            >
              <h1 className="text-lg font-bold text-[#1D1D1F] tracking-tight">NYEE</h1>
              <p className="text-[10px] text-[#6E6E73] -mt-0.5">by ZYRO Solutions</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 px-2 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link href={item.href} key={item.href}>
              <SpringPressable className="w-full">
                <div
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 w-full ${
                    isActive
                      ? "bg-[#0071E3]/10 text-[#0071E3]"
                      : "text-[#6E6E73] hover:bg-black/[0.03] hover:text-[#1D1D1F]"
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? "text-[#0071E3]" : ""}`} />
                  <AnimatePresence>
                    {!collapsed && (
                      <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className={`text-[13px] font-medium whitespace-nowrap ${isActive ? "text-[#0071E3]" : ""}`}
                      >
                        {item.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              </SpringPressable>
            </Link>
          );
        })}
      </nav>

      {/* Collapse Toggle */}
      <div className="px-2 mt-2">
        <SpringPressable onClick={() => setCollapsed(!collapsed)} className="w-full">
          <div className="flex items-center justify-center py-2 rounded-xl hover:bg-black/[0.03] text-[#6E6E73] transition-colors">
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </div>
        </SpringPressable>
      </div>
    </motion.aside>
  );
}
