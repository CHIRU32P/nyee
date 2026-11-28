"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Search, Plus, Package, Mic, Receipt } from "lucide-react";
import { SpringPressable } from "@/components/ui/SpringPressable";
import { useNyeeStore } from "@/lib/store";

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/inventory": "Inventory",
  "/billing": "Billing / POS",
  "/customers": "Customers",
  "/suppliers": "Suppliers",
  "/tailoring": "Tailoring",
  "/expenses": "Expenses",
  "/automation": "Automation",
  "/settings": "Settings",
};

export function Topbar() {
  const pathname = usePathname();
  const title =
    Object.entries(ROUTE_TITLES).find(([path]) => pathname.startsWith(path))?.[1] || "NYEE";
  const currentUser = useNyeeStore((s) => s.auth.currentUser);
  const currentShop = useNyeeStore((s) => s.auth.currentShop);
  const globalSearch = useNyeeStore((s) => s.globalSearch);
  const setGlobalSearch = useNyeeStore((s) => s.setGlobalSearch);
  const setVoiceDrawerOpen = useNyeeStore((s) => s.setVoiceDrawerOpen);

  const initials = (currentUser?.name || "VK")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="glass-topbar h-16 flex items-center justify-between px-6 shrink-0 z-10">
      <div className="flex items-center gap-3">
        <h2 className="text-lg font-semibold text-[#1D1D1F]">{title}</h2>
        <span className="hidden md:inline-block text-xs text-[#6E6E73] px-2.5 py-1 rounded-full bg-black/[0.04]">
          {currentShop.name}
        </span>
      </div>

      <div className="flex-1 max-w-md mx-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6E6E73]" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Search products, bills, customers..."
            className="glass-input w-full pl-10 pr-4 py-2 text-sm text-[#1D1D1F] placeholder:text-[#6E6E73]/60"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Link href="/billing">
          <SpringPressable>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#0071E3]/10 text-[#0071E3]">
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">New Bill</span>
            </div>
          </SpringPressable>
        </Link>

        <Link href="/inventory">
          <SpringPressable>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#34C759]/10 text-[#1E7E34]">
              <Package className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Add Stock</span>
            </div>
          </SpringPressable>
        </Link>

        <SpringPressable onClick={() => setVoiceDrawerOpen(true)}>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#5856D6]/10 text-[#5856D6]">
            <Mic className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Ask NYEE</span>
          </div>
        </SpringPressable>

        <Link href="/expenses">
          <SpringPressable>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#FF9F0A]/10 text-[#A65300]">
              <Receipt className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Expense</span>
            </div>
          </SpringPressable>
        </Link>

        <div className="ml-3 flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-[#0071E3]/10 flex items-center justify-center">
            <span className="text-xs font-semibold text-[#0071E3]">{initials}</span>
          </div>
          <div className="hidden xl:block">
            <p className="text-xs font-medium text-[#1D1D1F]">{currentUser?.name}</p>
            <p className="text-[10px] text-[#6E6E73]">{currentUser?.role}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
