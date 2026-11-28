"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import QRCode from "qrcode";
import { useNyeeStore } from "@/lib/store";
import { formatCurrency, generateUPILink, cn } from "@/lib/utils";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassModal } from "@/components/ui/GlassModal";
import { SpringPressable } from "@/components/ui/SpringPressable";
import { Badge } from "@/components/ui/Badge";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  CreditCard,
  Banknote,
  Smartphone,
  X,
  MessageCircle,
  Printer,
} from "lucide-react";
import toast from "react-hot-toast";
import type { Product, ProductVariant, PaymentMethod, Sale } from "@/lib/types";

interface CartEntry {
  variant: ProductVariant;
  product: Product;
  qty: number;
  discountPercent: number;
}

export default function BillingPage() {
  const products = useNyeeStore((s) => s.products.list);
  const customers = useNyeeStore((s) => s.customers.list);
  const shop = useNyeeStore((s) => s.auth.currentShop);
  const createSale = useNyeeStore((s) => s.sales.createSale);

  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [paymentMode, setPaymentMode] = useState<PaymentMethod>("Cash");
  const [selectedCustomer, setSelectedCustomer] = useState<string>("");
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState<string>("");

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => p.isActive)
      .flatMap((p) =>
        p.variants
          .filter(
            (v) =>
              !q ||
              p.name.toLowerCase().includes(q) ||
              v.sku.toLowerCase().includes(q) ||
              v.barcode.includes(q) ||
              v.color.toLowerCase().includes(q)
          )
          .map((v) => ({ product: p, variant: v }))
      )
      .slice(0, 12);
  }, [search, products]);

  const addToCart = useCallback((product: Product, variant: ProductVariant) => {
    if (variant.stockQty <= 0) {
      toast.error("Item is out of stock");
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.variant.id === variant.id);
      if (existing) {
        return prev.map((c) =>
          c.variant.id === variant.id
            ? { ...c, qty: Math.min(c.qty + 1, variant.stockQty) }
            : c
        );
      }
      return [...prev, { variant, product, qty: 1, discountPercent: 0 }];
    });
  }, []);

  const updateQty = (variantId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.variant.id !== variantId) return c;
          const newQty = c.qty + delta;
          if (newQty <= 0) return null;
          return { ...c, qty: Math.min(newQty, c.variant.stockQty) };
        })
        .filter(Boolean) as CartEntry[]
    );
  };

  const removeFromCart = (variantId: string) => {
    setCart((prev) => prev.filter((c) => c.variant.id !== variantId));
  };

  const cartItems = useMemo(() => {
    return cart.map((c) => {
      const basePrice = c.variant.sellingPrice * c.qty;
      const discountAmt = (basePrice * c.discountPercent) / 100;
      const taxable = basePrice - discountAmt;
      const gstRate = c.variant.gstPercent;
      const cgst = Math.round(((taxable * gstRate) / 200) * 100) / 100;
      const sgst = cgst;
      const lineTotal = Math.round((taxable + cgst + sgst) * 100) / 100;
      return { ...c, cgst, sgst, lineTotal, discountAmt, taxable };
    });
  }, [cart]);

  const subtotal = cartItems.reduce((s, c) => s + c.variant.sellingPrice * c.qty, 0);
  const totalDiscount = cartItems.reduce((s, c) => s + c.discountAmt, 0);
  const totalCGST = cartItems.reduce((s, c) => s + c.cgst, 0);
  const totalSGST = cartItems.reduce((s, c) => s + c.sgst, 0);
  const grandTotal = Math.round(cartItems.reduce((s, c) => s + c.lineTotal, 0));

  useEffect(() => {
    if (!lastSale) return;
    const link = generateUPILink(
      shop.upi_id,
      lastSale.grandTotal,
      lastSale.invoiceNumber,
      shop.name
    );
    QRCode.toDataURL(link, { width: 180, margin: 1 })
      .then(setUpiQrDataUrl)
      .catch(() => setUpiQrDataUrl(""));
  }, [lastSale, shop.upi_id, shop.name]);

  const generateBill = () => {
    if (cart.length === 0) return;
    const cust = selectedCustomer
      ? customers.find((c) => c.id === selectedCustomer)
      : undefined;

    const sale = createSale({
      customer_id: cust?.id,
      customerName: cust?.name || "Walk-in Customer",
      customerPhone: cust?.phone,
      paymentMethod: paymentMode,
      items: cartItems.map((c) => ({
        product_id: c.product.id,
        variant_id: c.variant.id,
        productName: c.product.name,
        variantLabel: `${c.variant.size} / ${c.variant.color}`,
        sku: c.variant.sku,
        qty: c.qty,
        unitPrice: c.variant.sellingPrice,
        mrp: c.variant.mrp,
        discountPercent: c.discountPercent,
        discountAmount: c.discountAmt,
        taxableAmount: c.taxable,
        gstPercent: c.variant.gstPercent,
        cgst: c.cgst,
        sgst: c.sgst,
        lineTotal: c.lineTotal,
      })),
    });

    setLastSale(sale);
    setCart([]);
    toast.success(`Bill ${sale.invoiceNumber} generated!`);
  };

  const handleWhatsAppShare = () => {
    if (!lastSale) return;
    const msg = `Namaste! Thank you for shopping at ${shop.name}.\nInvoice: ${lastSale.invoiceNumber}\nTotal: ${formatCurrency(lastSale.grandTotal, { decimals: 0 })}\nPayment: ${lastSale.paymentMethod}\nVisit again! 🙏`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const paymentModes: { mode: PaymentMethod; icon: React.ReactNode; label: string }[] = [
    { mode: "Cash", icon: <Banknote className="w-4 h-4" />, label: "Cash" },
    { mode: "UPI", icon: <Smartphone className="w-4 h-4" />, label: "UPI" },
    { mode: "Card", icon: <CreditCard className="w-4 h-4" />, label: "Card" },
    { mode: "Udhar", icon: <CreditCard className="w-4 h-4" />, label: "Udhar" },
  ];

  return (
    <div className="flex flex-col lg:flex-row gap-5 lg:h-[calc(100vh-7rem)]">
      {/* Left: Product Search */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6E6E73]" />
          <input
            type="text"
            placeholder="Search by product name, SKU, color, or barcode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="glass-input w-full pl-10 pr-4 py-3 text-sm"
            autoFocus
          />
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          <div className="grid grid-cols-2 xl:grid-cols-3 gap-3">
            {searchResults.map(({ product, variant }) => (
              <SpringPressable
                key={variant.id}
                onClick={() => addToCart(product, variant)}
                className="w-full"
              >
                <GlassCard className="p-3.5 cursor-pointer hover:border-[#0071E3]/30 transition-colors w-full">
                  <p className="text-sm font-medium text-[#1D1D1F] line-clamp-1">
                    {product.name}
                  </p>
                  <p className="text-xs text-[#6E6E73] mt-0.5">
                    {variant.size} · {variant.color}
                  </p>
                  <div className="flex items-center justify-between mt-2.5">
                    <span className="text-sm font-semibold tabular-nums text-[#0071E3]">
                      {formatCurrency(variant.sellingPrice, { decimals: 0 })}
                    </span>
                    <Badge
                      variant={
                        variant.stockQty === 0
                          ? "danger"
                          : variant.stockQty <= variant.reorderThreshold
                            ? "warning"
                            : "success"
                      }
                      size="sm"
                    >
                      {variant.stockQty} left
                    </Badge>
                  </div>
                </GlassCard>
              </SpringPressable>
            ))}
            {searchResults.length === 0 && (
              <p className="col-span-full text-center text-sm text-[#6E6E73] py-8">
                No products match &quot;{search}&quot;
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Right: Cart */}
      <div className="w-full lg:w-[390px] shrink-0 flex flex-col glass-card rounded-2xl p-4">
        <h3 className="text-sm font-semibold text-[#1D1D1F] mb-3 flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-[#0071E3]" />
          POS Cart ({cart.length} items)
        </h3>

        <select
          value={selectedCustomer}
          onChange={(e) => setSelectedCustomer(e.target.value)}
          className="glass-input w-full px-3 py-2 text-xs mb-3"
        >
          <option value="">Walk-in Customer</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.phone})
            </option>
          ))}
        </select>

        <div className="flex-1 overflow-y-auto space-y-2 mb-3">
          <AnimatePresence>
            {cartItems.map((c) => (
              <motion.div
                key={c.variant.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
                className="p-3 rounded-xl bg-white/70 border border-black/[0.06]"
              >
                <div className="flex items-start justify-between mb-1.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-[#1D1D1F] truncate">
                      {c.product.name}
                    </p>
                    <p className="text-[10px] text-[#6E6E73]">
                      {c.variant.size} · {c.variant.color} · GST {c.variant.gstPercent}%
                    </p>
                  </div>
                  <SpringPressable onClick={() => removeFromCart(c.variant.id)}>
                    <X className="w-3.5 h-3.5 text-[#FF3B30]" />
                  </SpringPressable>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <SpringPressable onClick={() => updateQty(c.variant.id, -1)}>
                      <div className="w-6 h-6 rounded-lg bg-[#F5F5F7] flex items-center justify-center">
                        <Minus className="w-3 h-3" />
                      </div>
                    </SpringPressable>
                    <span className="text-xs font-semibold tabular-nums w-6 text-center">
                      {c.qty}
                    </span>
                    <SpringPressable onClick={() => updateQty(c.variant.id, 1)}>
                      <div className="w-6 h-6 rounded-lg bg-[#F5F5F7] flex items-center justify-center">
                        <Plus className="w-3 h-3" />
                      </div>
                    </SpringPressable>
                  </div>
                  <span className="text-xs font-semibold tabular-nums">
                    {formatCurrency(c.lineTotal, { decimals: 0 })}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {cart.length === 0 && (
            <p className="text-xs text-[#6E6E73] text-center py-8">
              Click any product on the left to add to bill
            </p>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-black/[0.06] pt-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-[#6E6E73]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatCurrency(subtotal)}</span>
            </div>
            {totalDiscount > 0 && (
              <div className="flex justify-between text-[#34C759]">
                <span>Discount</span>
                <span className="tabular-nums">-{formatCurrency(totalDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#6E6E73]">
              <span>CGST</span>
              <span className="tabular-nums">{formatCurrency(totalCGST)}</span>
            </div>
            <div className="flex justify-between text-[#6E6E73]">
              <span>SGST</span>
              <span className="tabular-nums">{formatCurrency(totalSGST)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-[#1D1D1F] pt-1 border-t border-black/[0.06]">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatCurrency(grandTotal, { decimals: 0 })}</span>
            </div>
          </div>
        )}

        <div className="flex gap-2 mt-3 mb-3">
          {paymentModes.map((pm) => (
            <SpringPressable
              key={pm.mode}
              onClick={() => setPaymentMode(pm.mode)}
              className="flex-1"
            >
              <div
                className={cn(
                  "flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-[11px] font-medium transition-all border w-full",
                  paymentMode === pm.mode
                    ? "bg-[#0071E3] text-white border-[#0071E3]"
                    : "bg-white/60 text-[#6E6E73] border-black/[0.08]"
                )}
              >
                {pm.icon}
                {pm.label}
              </div>
            </SpringPressable>
          ))}
        </div>

        <GlassButton
          variant="primary"
          size="lg"
          onClick={generateBill}
          disabled={cart.length === 0}
          className="w-full"
        >
          Generate Bill — {formatCurrency(grandTotal, { decimals: 0 })}
        </GlassButton>
      </div>

      {/* Invoice & UPI QR Modal */}
      <GlassModal
        isOpen={!!lastSale}
        onClose={() => setLastSale(null)}
        title="Tax Invoice & UPI Payment"
        size="md"
      >
        {lastSale && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#F5F5F7]/70 border border-black/[0.06] space-y-2 text-xs">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-bold text-[#1D1D1F]">{shop.name}</p>
                  <p className="text-[#6E6E73]">GSTIN: {shop.gstin}</p>
                </div>
                <Badge variant="success" size="sm">
                  {lastSale.paymentMethod}
                </Badge>
              </div>
              <div className="flex justify-between pt-2 border-t border-black/[0.06]">
                <span className="font-semibold">{lastSale.invoiceNumber}</span>
                <span className="text-[#6E6E73]">{lastSale.customerName}</span>
              </div>
              <div className="space-y-1 pt-2">
                {lastSale.items.map((item) => (
                  <div key={item.id} className="flex justify-between">
                    <span>
                      {item.qty}x {item.productName} ({item.variantLabel})
                    </span>
                    <span className="font-medium tabular-nums">
                      {formatCurrency(item.lineTotal, { decimals: 0 })}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between pt-2 border-t border-black/[0.06] text-sm font-bold">
                <span>Total Paid</span>
                <span className="tabular-nums text-[#0071E3]">
                  {formatCurrency(lastSale.grandTotal, { decimals: 0 })}
                </span>
              </div>
            </div>

            {upiQrDataUrl && (
              <div className="flex flex-col items-center py-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={upiQrDataUrl}
                  alt="UPI QR Code"
                  className="w-36 h-36 rounded-xl border border-black/[0.08] p-1 bg-white"
                />
                <p className="text-[11px] text-[#6E6E73] mt-1">
                  Scan to pay {shop.upi_id}
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <GlassButton
                variant="secondary"
                icon={<MessageCircle className="w-4 h-4" />}
                onClick={handleWhatsAppShare}
              >
                WhatsApp Bill
              </GlassButton>
              <GlassButton
                variant="primary"
                icon={<Printer className="w-4 h-4" />}
                onClick={() => window.print()}
              >
                Print Invoice
              </GlassButton>
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
}
