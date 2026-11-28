"use client";

import React, { useState, useMemo } from "react";
import { useNyeeStore } from "@/lib/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassModal } from "@/components/ui/GlassModal";
import { GlassInput } from "@/components/ui/GlassInput";
import { SpringPressable } from "@/components/ui/SpringPressable";
import { Badge } from "@/components/ui/Badge";
import { Search, Truck, ClipboardList, Plus, Phone, MapPin } from "lucide-react";
import toast from "react-hot-toast";

export default function SuppliersPage() {
  const suppliers = useNyeeStore((s) => s.suppliers.list);
  const purchases = useNyeeStore((s) => s.suppliers.purchases);
  const addSupplier = useNyeeStore((s) => s.suppliers.addSupplier);
  const addPurchase = useNyeeStore((s) => s.suppliers.addPurchase);
  const lowStockItems = useNyeeStore((s) => s.inventory.lowStockItems);
  const shopId = useNyeeStore((s) => s.auth.currentShop.shop_id);

  const [search, setSearch] = useState("");
  const [showAddSupplier, setShowAddSupplier] = useState(false);
  const [showReorderModal, setShowReorderModal] = useState(false);

  const [name, setName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Surat");
  const [categoriesStr, setCategoriesStr] = useState("Sarees, Kurtis");

  const filtered = suppliers.filter(
    (s) =>
      !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.city.toLowerCase().includes(search.toLowerCase())
  );

  const groupedLowStock = useMemo(() => {
    const groups = new Map<string, typeof lowStockItems>();
    lowStockItems.forEach((item) => {
      const matchedSupplier =
        suppliers.find((s) => s.categories.includes(item.product.category))?.name ??
        "General Wholesale";
      const list = groups.get(matchedSupplier) ?? [];
      list.push(item);
      groups.set(matchedSupplier, list);
    });
    return Array.from(groups.entries());
  }, [lowStockItems, suppliers]);

  const handleAddSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addSupplier({
      name: name.trim(),
      contactPerson: contactPerson.trim() || "Manager",
      phone: phone.trim() || "+91 98000 00000",
      address: `${city} Textile Market`,
      city: city.trim(),
      paymentTermsDays: 30,
      outstandingPayable: 0,
      categories: categoriesStr
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
    });
    toast.success(`Supplier ${name} added!`);
    setName("");
    setContactPerson("");
    setPhone("");
    setShowAddSupplier(false);
  };

  const handleCreatePOFromLowStock = () => {
    const firstSupplier = suppliers[0];
    if (!firstSupplier || lowStockItems.length === 0) return;
    const total = lowStockItems.reduce(
      (sum, i) => sum + i.variant.costPrice * Math.max(5, i.deficit + 5),
      0
    );
    addPurchase({
      supplier_id: firstSupplier.id,
      supplierName: firstSupplier.name,
      invoiceNumber: `PO-${Date.now().toString(36).toUpperCase()}`,
      invoiceDate: new Date().toISOString().split("T")[0],
      items: lowStockItems.map((i, idx) => ({
        id: `pi_${Date.now()}_${idx}`,
        shop_id: shopId,
        purchase_id: "",
        product_id: i.product.id,
        variant_id: i.variant.id,
        productName: i.product.name,
        sku: i.variant.sku,
        qty: Math.max(5, i.deficit + 5),
        costPrice: i.variant.costPrice,
        gstPercent: i.variant.gstPercent,
        taxAmount: 0,
        lineTotal: i.variant.costPrice * Math.max(5, i.deficit + 5),
      })),
      subtotal: total,
      totalGst: 0,
      totalAmount: total,
      paidAmount: 0,
      paymentStatus: "Unpaid",
      notes: "Auto-generated from low-stock reorder list",
    });
    toast.success("Purchase Order created & stock updated!");
    setShowReorderModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#1D1D1F]">
            Suppliers, Purchases &amp; Reorder Lists
          </h2>
          <p className="text-xs text-[#6E6E73]">
            {suppliers.length} active suppliers · {lowStockItems.length} items need reorder
          </p>
        </div>
        <div className="flex gap-2">
          <GlassButton
            variant="secondary"
            icon={<ClipboardList className="w-4 h-4" />}
            onClick={() => setShowReorderModal(true)}
          >
            Low-Stock Reorder List ({lowStockItems.length})
          </GlassButton>
          <GlassButton icon={<Plus className="w-4 h-4" />} onClick={() => setShowAddSupplier(true)}>
            Add Supplier
          </GlassButton>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6E6E73]" />
        <input
          type="text"
          placeholder="Search suppliers by name or city..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="glass-input w-full pl-10 pr-4 py-2.5 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((s) => (
          <SpringPressable key={s.id} className="w-full">
            <GlassCard className="p-4 w-full space-y-2.5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#0071E3]/10 flex items-center justify-center">
                    <Truck className="w-4 h-4 text-[#0071E3]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#1D1D1F]">{s.name}</p>
                    <p className="text-xs text-[#6E6E73]">{s.contactPerson}</p>
                  </div>
                </div>
                {s.outstandingPayable > 0 && (
                  <Badge variant="warning" size="sm">
                    {formatCurrency(s.outstandingPayable, { decimals: 0 })}
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs text-[#6E6E73]">
                <span className="flex items-center gap-1">
                  <Phone className="w-3 h-3" /> {s.phone}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {s.city}
                </span>
              </div>
              <div className="flex gap-1.5 flex-wrap pt-1">
                {s.categories.map((cat) => (
                  <Badge key={cat} variant="neutral" size="sm">
                    {cat}
                  </Badge>
                ))}
              </div>
            </GlassCard>
          </SpringPressable>
        ))}
      </div>

      {/* Purchase History */}
      <GlassCard className="p-5">
        <h3 className="text-sm font-semibold text-[#1D1D1F] mb-3">Recent Purchase Orders</h3>
        <div className="space-y-2">
          {purchases.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-[#F5F5F7]/70 text-xs"
            >
              <div>
                <p className="font-semibold text-[#1D1D1F]">
                  {p.invoiceNumber} · {p.supplierName}
                </p>
                <p className="text-[#6E6E73]">
                  {formatDate(p.invoiceDate)} · {p.items.length} line items
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold tabular-nums">
                  {formatCurrency(p.totalAmount, { decimals: 0 })}
                </p>
                <Badge
                  variant={p.paymentStatus === "Paid" ? "success" : "warning"}
                  size="sm"
                >
                  {p.paymentStatus}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Low-Stock Reorder Modal */}
      <GlassModal
        isOpen={showReorderModal}
        onClose={() => setShowReorderModal(false)}
        title="Low-Stock Purchase List (Grouped by Supplier)"
        size="lg"
      >
        <div className="space-y-4">
          {groupedLowStock.map(([supplierName, items]) => (
            <div
              key={supplierName}
              className="p-3.5 rounded-2xl bg-[#F5F5F7]/70 border border-black/[0.06] space-y-2"
            >
              <p className="text-xs font-semibold text-[#0071E3] uppercase tracking-wider">
                {supplierName}
              </p>
              {items.map(({ product, variant, deficit }) => (
                <div
                  key={variant.id}
                  className="flex items-center justify-between text-xs py-1 border-b border-black/[0.04] last:border-0"
                >
                  <div>
                    <span className="font-medium text-[#1D1D1F]">{product.name}</span>
                    <span className="text-[#6E6E73] ml-2">
                      ({variant.size} · {variant.color})
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="warning" size="sm">
                      {variant.stockQty} left
                    </Badge>
                    <span className="font-semibold text-[#1D1D1F] tabular-nums">
                      Order +{Math.max(5, deficit + 5)} pcs
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ))}
          {groupedLowStock.length === 0 && (
            <p className="text-sm text-[#6E6E73] text-center py-6">
              All variants are above reorder threshold!
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton variant="secondary" onClick={() => setShowReorderModal(false)}>
              Close
            </GlassButton>
            {groupedLowStock.length > 0 && (
              <GlassButton variant="primary" onClick={handleCreatePOFromLowStock}>
                Create &amp; Receive PO
              </GlassButton>
            )}
          </div>
        </div>
      </GlassModal>

      {/* Add Supplier Modal */}
      <GlassModal
        isOpen={showAddSupplier}
        onClose={() => setShowAddSupplier(false)}
        title="Add New Supplier"
        size="sm"
      >
        <form onSubmit={handleAddSupplier} className="space-y-3">
          <GlassInput
            label="Supplier / Mill Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <GlassInput
            label="Contact Person"
            value={contactPerson}
            onChange={(e) => setContactPerson(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <GlassInput label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <GlassInput label="City" value={city} onChange={(e) => setCity(e.target.value)} />
          </div>
          <GlassInput
            label="Categories (comma separated)"
            value={categoriesStr}
            onChange={(e) => setCategoriesStr(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton variant="secondary" onClick={() => setShowAddSupplier(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary">
              Save Supplier
            </GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
