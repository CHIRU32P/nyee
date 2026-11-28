"use client";

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNyeeStore } from "@/lib/store";
import { formatCurrency, generateBarcode, generateSKU } from "@/lib/utils";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassModal } from "@/components/ui/GlassModal";
import { GlassInput } from "@/components/ui/GlassInput";
import { SpringPressable } from "@/components/ui/SpringPressable";
import { Badge } from "@/components/ui/Badge";
import { Search, Plus, Package, ChevronDown, ChevronUp, QrCode, Flame } from "lucide-react";
import toast from "react-hot-toast";

const CATEGORIES = ["All", "Sarees", "Shirts", "Kurtis", "Footwear", "Kids Wear", "Accessories"];

export default function InventoryPage() {
  const products = useNyeeStore((s) => s.products.list);
  const addProduct = useNyeeStore((s) => s.products.addProduct);
  const updateStock = useNyeeStore((s) => s.inventory.updateStock);
  const deadSizeItems = useNyeeStore((s) => s.inventory.deadSizeItems);
  const shopId = useNyeeStore((s) => s.auth.currentShop.shop_id);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [barcodePreview, setBarcodePreview] = useState<{
    name: string;
    sku: string;
    barcode: string;
    mrp: number;
    sellingPrice: number;
    variant: string;
  } | null>(null);

  // Add Product Form State
  const [name, setName] = useState("");
  const [newCategory, setNewCategory] = useState("Shirts");
  const [brand, setBrand] = useState("");
  const [size, setSize] = useState("L (40)");
  const [color, setColor] = useState("Royal Blue");
  const [costPrice, setCostPrice] = useState("750");
  const [sellingPrice, setSellingPrice] = useState("1299");
  const [mrp, setMrp] = useState("1499");
  const [stockQty, setStockQty] = useState("12");
  const [fabric, setFabric] = useState("Uppada Soft Silk");
  const [blousePiece, setBlousePiece] = useState(true);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchCat = category === "All" || p.category === category;
      const matchSearch =
        !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.brand.toLowerCase().includes(search.toLowerCase()) ||
        p.variants.some(
          (v) =>
            v.sku.toLowerCase().includes(search.toLowerCase()) ||
            v.barcode.includes(search)
        );
      return matchCat && matchSearch && p.isActive;
    });
  }, [products, search, category]);

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const sku = generateSKU(newCategory, name, size, color);
    const barcode = generateBarcode();
    addProduct({
      name: name.trim(),
      category: newCategory,
      brand: brand.trim() || "House Brand",
      hsnCode: newCategory === "Sarees" ? "5007" : "6205",
      isActive: true,
      sareeFields:
        newCategory === "Sarees"
          ? {
              fabric,
              weave: "Handloom",
              borderType: "Zari Border",
              blousePieceIncluded: blousePiece,
            }
          : undefined,
      variants: [
        {
          id: `var_${Date.now()}`,
          shop_id: shopId,
          product_id: "",
          size,
          color,
          sku,
          barcode,
          costPrice: Number(costPrice) || 500,
          sellingPrice: Number(sellingPrice) || 999,
          mrp: Number(mrp) || 1199,
          gstPercent: Number(sellingPrice) > 1000 ? 12 : 5,
          stockQty: Number(stockQty) || 0,
          reorderThreshold: 4,
          created_at: new Date().toISOString(),
        },
      ],
    });
    toast.success(`${name} added to inventory!`);
    setName("");
    setBrand("");
    setShowAddModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#1D1D1F]">
            Apparel, Saree &amp; Footwear Inventory
          </h2>
          <p className="text-xs text-[#6E6E73]">
            {products.length} products · {deadSizeItems.length} dead-size alerts (&gt;60 days unsold)
          </p>
        </div>
        <GlassButton icon={<Plus className="w-4 h-4" />} onClick={() => setShowAddModal(true)}>
          Add Product
        </GlassButton>
      </div>

      {deadSizeItems.length > 0 && (
        <GlassCard className="p-3.5 border-[#FF9F0A]/30 bg-[#FF9F0A]/[0.04]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#A65300] mb-1.5">
            <Flame className="w-4 h-4 text-[#FF9F0A]" />
            Dead-Size Clearance Alert ({deadSizeItems.length} variants unsold &gt; 60 days)
          </div>
          <div className="flex gap-2 flex-wrap">
            {deadSizeItems.slice(0, 4).map(({ product, variant, daysUnsold }) => (
              <Badge key={variant.id} variant="warning" size="sm">
                {product.name} ({variant.size}) · {daysUnsold}d
              </Badge>
            ))}
          </div>
        </GlassCard>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6E6E73]" />
          <input
            type="text"
            placeholder="Search by name, brand, SKU, barcode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="glass-input w-full pl-10 pr-4 py-2.5 text-sm"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map((cat) => (
            <SpringPressable key={cat} onClick={() => setCategory(cat)}>
              <div
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  category === cat
                    ? "bg-[#0071E3] text-white shadow-sm"
                    : "bg-white/60 text-[#6E6E73] border border-[rgba(0,0,0,0.08)] hover:bg-white/80"
                }`}
              >
                {cat}
              </div>
            </SpringPressable>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((product) => {
          const totalStock = product.variants.reduce((s, v) => s + v.stockQty, 0);
          const totalValue = product.variants.reduce(
            (s, v) => s + v.sellingPrice * v.stockQty,
            0
          );
          const isExpanded = expandedId === product.id;

          return (
            <motion.div key={product.id} layout>
              <SpringPressable
                onClick={() => setExpandedId(isExpanded ? null : product.id)}
                className="w-full"
              >
                <GlassCard className="p-4 w-full">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#0071E3]/10 flex items-center justify-center">
                        <Package className="w-5 h-5 text-[#0071E3]" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#1D1D1F]">{product.name}</p>
                        <p className="text-xs text-[#6E6E73]">
                          {product.brand} · {product.category} · {product.variants.length} variants
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm font-medium tabular-nums">{totalStock} pcs</p>
                        <p className="text-xs text-[#6E6E73] tabular-nums">
                          {formatCurrency(totalValue, { decimals: 0 })}
                        </p>
                      </div>
                      <Badge
                        variant={
                          product.variants.some((v) => v.stockQty === 0)
                            ? "danger"
                            : product.variants.some((v) => v.stockQty <= v.reorderThreshold)
                              ? "warning"
                              : "success"
                        }
                        size="sm"
                      >
                        {product.variants.some((v) => v.stockQty === 0)
                          ? "Out"
                          : product.variants.some((v) => v.stockQty <= v.reorderThreshold)
                            ? "Low"
                            : "OK"}
                      </Badge>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-[#6E6E73]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#6E6E73]" />
                      )}
                    </div>
                  </div>
                </GlassCard>
              </SpringPressable>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 24 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 ml-4 mr-1 p-4 rounded-2xl bg-white/75 border border-black/[0.06] backdrop-blur-xl">
                      {product.sareeFields && (
                        <div className="mb-3 flex gap-2 flex-wrap">
                          <Badge variant="neutral" size="sm">
                            {product.sareeFields.fabric}
                          </Badge>
                          <Badge variant="neutral" size="sm">
                            {product.sareeFields.weave}
                          </Badge>
                          <Badge variant="neutral" size="sm">
                            {product.sareeFields.borderType}
                          </Badge>
                          {product.sareeFields.blousePieceIncluded && (
                            <Badge variant="success" size="sm">
                              Blouse Piece Included
                            </Badge>
                          )}
                        </div>
                      )}
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-black/[0.06]">
                              <th className="text-left py-2 px-2 text-[#6E6E73] font-medium">Size</th>
                              <th className="text-left py-2 px-2 text-[#6E6E73] font-medium">Color</th>
                              <th className="text-left py-2 px-2 text-[#6E6E73] font-medium">SKU</th>
                              <th className="text-right py-2 px-2 text-[#6E6E73] font-medium">Cost</th>
                              <th className="text-right py-2 px-2 text-[#6E6E73] font-medium">Selling</th>
                              <th className="text-right py-2 px-2 text-[#6E6E73] font-medium">MRP</th>
                              <th className="text-right py-2 px-2 text-[#6E6E73] font-medium">Stock</th>
                              <th className="text-right py-2 px-2 text-[#6E6E73] font-medium">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {product.variants.map((v) => (
                              <tr key={v.id} className="border-b border-black/[0.03]">
                                <td className="py-2 px-2 font-medium">{v.size}</td>
                                <td className="py-2 px-2">{v.color}</td>
                                <td className="py-2 px-2 text-[#6E6E73] font-mono">{v.sku}</td>
                                <td className="py-2 px-2 text-right tabular-nums">
                                  {formatCurrency(v.costPrice, { decimals: 0 })}
                                </td>
                                <td className="py-2 px-2 text-right tabular-nums">
                                  {formatCurrency(v.sellingPrice, { decimals: 0 })}
                                </td>
                                <td className="py-2 px-2 text-right tabular-nums text-[#6E6E73]">
                                  {formatCurrency(v.mrp, { decimals: 0 })}
                                </td>
                                <td className="py-2 px-2 text-right">
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded-md font-semibold tabular-nums ${
                                      v.stockQty === 0
                                        ? "bg-[#FF3B30]/10 text-[#FF3B30]"
                                        : v.stockQty <= v.reorderThreshold
                                          ? "bg-[#FF9F0A]/10 text-[#FF9F0A]"
                                          : "bg-[#34C759]/10 text-[#34C759]"
                                    }`}
                                  >
                                    {v.stockQty}
                                  </span>
                                </td>
                                <td className="py-2 px-2 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <SpringPressable
                                      onClick={() => {
                                        updateStock(product.id, v.id, 1);
                                        toast.success(`Added 1 pc to ${v.sku}`);
                                      }}
                                    >
                                      <span className="px-2 py-0.5 rounded bg-[#0071E3]/10 text-[#0071E3] font-medium">
                                        +1
                                      </span>
                                    </SpringPressable>
                                    <SpringPressable
                                      onClick={() =>
                                        setBarcodePreview({
                                          name: product.name,
                                          sku: v.sku,
                                          barcode: v.barcode,
                                          mrp: v.mrp,
                                          sellingPrice: v.sellingPrice,
                                          variant: `${v.size} · ${v.color}`,
                                        })
                                      }
                                    >
                                      <span className="p-1 rounded bg-black/[0.04] text-[#6E6E73]">
                                        <QrCode className="w-3.5 h-3.5" />
                                      </span>
                                    </SpringPressable>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}

        {filtered.length === 0 && (
          <div className="text-center py-16">
            <Package className="w-12 h-12 text-[#6E6E73]/30 mx-auto mb-3" />
            <p className="text-sm text-[#6E6E73]">No products found</p>
          </div>
        )}
      </div>

      {/* Add Product Modal */}
      <GlassModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Product"
        size="md"
      >
        <form onSubmit={handleCreateProduct} className="space-y-3">
          <GlassInput
            label="Product Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Raymond Linen Formal Shirt"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6E6E73] mb-1">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="glass-input w-full px-3 py-2 text-sm"
              >
                {CATEGORIES.filter((c) => c !== "All").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <GlassInput
              label="Brand"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="e.g., Raymond"
            />
          </div>
          {newCategory === "Sarees" && (
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[#0071E3]/[0.04]">
              <GlassInput
                label="Fabric / Weave"
                value={fabric}
                onChange={(e) => setFabric(e.target.value)}
              />
              <label className="flex items-center gap-2 text-xs font-medium text-[#1D1D1F] mt-5">
                <input
                  type="checkbox"
                  checked={blousePiece}
                  onChange={(e) => setBlousePiece(e.target.checked)}
                />
                Blouse Piece Included
              </label>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <GlassInput label="Size" value={size} onChange={(e) => setSize(e.target.value)} />
            <GlassInput label="Color" value={color} onChange={(e) => setColor(e.target.value)} />
          </div>
          <div className="grid grid-cols-4 gap-2">
            <GlassInput
              label="Cost (₹)"
              type="number"
              value={costPrice}
              onChange={(e) => setCostPrice(e.target.value)}
            />
            <GlassInput
              label="Selling (₹)"
              type="number"
              value={sellingPrice}
              onChange={(e) => setSellingPrice(e.target.value)}
            />
            <GlassInput
              label="MRP (₹)"
              type="number"
              value={mrp}
              onChange={(e) => setMrp(e.target.value)}
            />
            <GlassInput
              label="Stock"
              type="number"
              value={stockQty}
              onChange={(e) => setStockQty(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <GlassButton variant="secondary" onClick={() => setShowAddModal(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary">
              Save Product
            </GlassButton>
          </div>
        </form>
      </GlassModal>

      {/* Barcode / Price Tag Preview Modal */}
      <GlassModal
        isOpen={!!barcodePreview}
        onClose={() => setBarcodePreview(null)}
        title="Price Tag & Barcode Preview"
        size="sm"
      >
        {barcodePreview && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl border border-dashed border-black/20 bg-white text-center space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[#6E6E73]">
                Sri Lakshmi Textiles
              </p>
              <p className="text-sm font-bold text-[#1D1D1F]">{barcodePreview.name}</p>
              <p className="text-xs text-[#6E6E73]">{barcodePreview.variant}</p>
              <div className="py-2 font-mono text-xs tracking-widest bg-[#F5F5F7] rounded-lg my-2">
                |||| || ||| |||| |||
                <div className="text-[11px] font-semibold mt-0.5">{barcodePreview.barcode}</div>
              </div>
              <p className="text-xs text-[#6E6E73] font-mono">SKU: {barcodePreview.sku}</p>
              <div className="flex items-center justify-center gap-3 pt-1">
                <span className="text-xs line-through text-[#6E6E73]">
                  MRP {formatCurrency(barcodePreview.mrp, { decimals: 0 })}
                </span>
                <span className="text-lg font-bold text-[#1D1D1F] tabular-nums">
                  {formatCurrency(barcodePreview.sellingPrice, { decimals: 0 })}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <GlassButton variant="secondary" onClick={() => setBarcodePreview(null)}>
                Close
              </GlassButton>
              <GlassButton variant="primary" onClick={() => window.print()}>
                Print Label
              </GlassButton>
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
}
