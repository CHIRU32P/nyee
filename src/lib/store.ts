"use client";

import { create } from "zustand";
import { v4 as uuidv4 } from "uuid";
import {
  dbAdjustStockAtomic,
  dbCreateSaleAtomic,
  dbInsertCustomer,
  dbInsertExpense,
  dbInsertProductWithVariants,
  dbRecordUdharPaymentAtomic,
  dbUpdateShop,
  type HydratedSupabaseData,
} from "@/lib/supabase/sync";
import type {
  AutomationRule,
  Customer,
  DashboardKPIs,
  DeadSizeAlertItem,
  EODReconciliation,
  Expense,
  LowStockAlertItem,
  Product,
  ProductVariant,
  Purchase,
  Sale,
  SaleItem,
  Shop,
  Supplier,
  TailoringJob,
  TailoringJobStatus,
  UdharTransaction,
  User,
  UserRole,
  VoiceAuditLog,
} from "./types";

const SHOP_ID = "shop_vizag_sltr_001";
const SEED_TODAY = "2026-11-25";
const SEED_NOW = "2026-11-25T10:00:00.000Z";

const INITIAL_SHOP: Shop = {
  id: SHOP_ID,
  shop_id: SHOP_ID,
  name: "Sri Lakshmi Textiles & Readymades",
  address: "Door No. 28-14-12, Jagadamba Junction, Main Road",
  city: "Visakhapatnam",
  state: "Andhra Pradesh",
  pincode: "530020",
  phone: "+91 891 274 8899",
  gstin: "37AABCS1429B1Z5",
  upi_id: "srilakshmi.vizag@okicici",
  currency: "INR",
  created_at: "2024-04-01T09:00:00.000Z",
  updated_at: SEED_NOW,
};

const INITIAL_USERS: User[] = [
  {
    id: "usr_owner_01",
    shop_id: SHOP_ID,
    name: "Venkateswara Rao K.",
    email: "venkat@srilakshmitextiles.in",
    phone: "+91 98481 44520",
    role: "Owner",
    pin: "1978",
    is_active: true,
    created_at: "2024-04-01T09:00:00.000Z",
  },
  {
    id: "usr_mgr_02",
    shop_id: SHOP_ID,
    name: "Padmavathi Devi M.",
    email: "padma@srilakshmitextiles.in",
    phone: "+91 98490 22311",
    role: "Manager",
    pin: "2045",
    is_active: true,
    created_at: "2024-05-10T09:00:00.000Z",
  },
  {
    id: "usr_cash_03",
    shop_id: SHOP_ID,
    name: "Sai Kiran P.",
    email: "kiran@srilakshmitextiles.in",
    phone: "+91 97014 88765",
    role: "Cashier",
    pin: "3312",
    is_active: true,
    created_at: "2024-08-18T09:00:00.000Z",
  },
];

const INITIAL_PRODUCTS: Product[] = [
  {
    id: "prod_saree_01",
    shop_id: SHOP_ID,
    name: "Kanchipuram Pure Silk Wedding Saree",
    category: "Sarees",
    brand: "Nalli Heritage Looms",
    hsnCode: "5007",
    description: "Handwoven pure mulberry silk with traditional temple zari border.",
    sareeFields: {
      fabric: "Pure Mulberry Silk",
      weave: "Kanchipuram Korvai",
      borderType: "Temple Zari",
      blousePieceIncluded: true,
      lengthMeters: 6.25,
      zariType: "2G Pure Gold Zari",
    },
    variants: [
      {
        id: "var_01_a",
        shop_id: SHOP_ID,
        product_id: "prod_saree_01",
        size: "6.25m",
        color: "Crimson Maroon",
        sku: "SAR-KAN-625M-CRI",
        barcode: "8901425001014",
        costPrice: 11200,
        sellingPrice: 14850,
        mrp: 16500,
        gstPercent: 5,
        stockQty: 4,
        reorderThreshold: 3,
        lastSoldAt: "2026-11-24T17:20:00.000Z",
        created_at: "2026-06-12T10:00:00.000Z",
      },
      {
        id: "var_01_b",
        shop_id: SHOP_ID,
        product_id: "prod_saree_01",
        size: "6.25m",
        color: "Peacock Blue",
        sku: "SAR-KAN-625M-PEA",
        barcode: "8901425001021",
        costPrice: 11500,
        sellingPrice: 15200,
        mrp: 16900,
        gstPercent: 5,
        stockQty: 2,
        reorderThreshold: 3,
        lastSoldAt: "2026-11-25T09:10:00.000Z",
        created_at: "2026-06-12T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-06-12T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_saree_02",
    shop_id: SHOP_ID,
    name: "Uppada Jamdani Soft Silk Saree",
    category: "Sarees",
    brand: "Godavari Handlooms",
    hsnCode: "5007",
    description: "Lightweight Uppada silk saree popular for festive occasions in coastal AP.",
    sareeFields: {
      fabric: "Uppada Soft Silk",
      weave: "Jamdani Handloom",
      borderType: "Kaddi Silver Zari",
      blousePieceIncluded: true,
      lengthMeters: 6.2,
      zariType: "Tested Silver Zari",
    },
    variants: [
      {
        id: "var_02_a",
        shop_id: SHOP_ID,
        product_id: "prod_saree_02",
        size: "6.2m",
        color: "Mango Yellow",
        sku: "SAR-UPP-62M-MAN",
        barcode: "8901425001038",
        costPrice: 4600,
        sellingPrice: 6450,
        mrp: 7200,
        gstPercent: 5,
        stockQty: 7,
        reorderThreshold: 4,
        lastSoldAt: "2026-11-23T15:30:00.000Z",
        created_at: "2026-07-04T10:00:00.000Z",
      },
      {
        id: "var_02_b",
        shop_id: SHOP_ID,
        product_id: "prod_saree_02",
        size: "6.2m",
        color: "Rani Pink",
        sku: "SAR-UPP-62M-RAN",
        barcode: "8901425001045",
        costPrice: 4600,
        sellingPrice: 6450,
        mrp: 7200,
        gstPercent: 5,
        stockQty: 2,
        reorderThreshold: 4,
        lastSoldAt: "2026-11-25T08:45:00.000Z",
        created_at: "2026-07-04T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-07-04T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_saree_03",
    shop_id: SHOP_ID,
    name: "Mangalagiri Cotton Daily Wear Saree",
    category: "Sarees",
    brand: "APCO Weavers",
    hsnCode: "5208",
    description: "Breathable pure combed cotton saree with signature Nizam border.",
    sareeFields: {
      fabric: "100% Combed Cotton",
      weave: "Mangalagiri Plain",
      borderType: "Nizam Zari Border",
      blousePieceIncluded: true,
      lengthMeters: 6.2,
    },
    variants: [
      {
        id: "var_03_a",
        shop_id: SHOP_ID,
        product_id: "prod_saree_03",
        size: "6.2m",
        color: "Mustard & Teal",
        sku: "SAR-MAN-62M-MUS",
        barcode: "8901425001052",
        costPrice: 980,
        sellingPrice: 1450,
        mrp: 1650,
        gstPercent: 5,
        stockQty: 18,
        reorderThreshold: 6,
        lastSoldAt: "2026-11-25T09:40:00.000Z",
        created_at: "2026-08-01T10:00:00.000Z",
      },
      {
        id: "var_03_b",
        shop_id: SHOP_ID,
        product_id: "prod_saree_03",
        size: "6.2m",
        color: "Ivory Cream",
        sku: "SAR-MAN-62M-IVO",
        barcode: "8901425001069",
        costPrice: 980,
        sellingPrice: 1450,
        mrp: 1650,
        gstPercent: 5,
        stockQty: 11,
        reorderThreshold: 6,
        lastSoldAt: "2026-11-21T12:15:00.000Z",
        created_at: "2026-08-01T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-08-01T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_saree_04",
    shop_id: SHOP_ID,
    name: "Gadwal Pattu Sico Saree",
    category: "Sarees",
    brand: "Telangana Loom House",
    hsnCode: "5007",
    description: "Silk-cotton blend Gadwal saree with rich pallu and kuttu border.",
    sareeFields: {
      fabric: "Silk Cotton (Sico)",
      weave: "Gadwal Kuttu",
      borderType: "Rich Zari Kuttu",
      blousePieceIncluded: true,
      lengthMeters: 6.2,
      zariType: "Antique Gold Zari",
    },
    variants: [
      {
        id: "var_04_a",
        shop_id: SHOP_ID,
        product_id: "prod_saree_04",
        size: "6.2m",
        color: "Bottle Green",
        sku: "SAR-GAD-62M-BOT",
        barcode: "8901425001076",
        costPrice: 3100,
        sellingPrice: 4250,
        mrp: 4800,
        gstPercent: 5,
        stockQty: 5,
        reorderThreshold: 3,
        lastSoldAt: "2026-11-20T18:00:00.000Z",
        created_at: "2026-07-15T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-07-15T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_shirt_01",
    shop_id: SHOP_ID,
    name: "Linen Club Slim Fit Formal Shirt",
    category: "Shirts",
    brand: "Linen Club",
    hsnCode: "6205",
    description: "European flax pure linen formal shirt for humid coastal weather.",
    variants: [
      {
        id: "var_05_a",
        shop_id: SHOP_ID,
        product_id: "prod_shirt_01",
        size: "M (39)",
        color: "Crisp White",
        sku: "SHR-LIN-M39-WHT",
        barcode: "8901425002011",
        costPrice: 1250,
        sellingPrice: 1899,
        mrp: 2299,
        gstPercent: 12,
        stockQty: 14,
        reorderThreshold: 5,
        lastSoldAt: "2026-11-25T08:50:00.000Z",
        created_at: "2026-07-20T10:00:00.000Z",
      },
      {
        id: "var_05_b",
        shop_id: SHOP_ID,
        product_id: "prod_shirt_01",
        size: "L (40)",
        color: "Sky Blue",
        sku: "SHR-LIN-L40-SKY",
        barcode: "8901425002028",
        costPrice: 1250,
        sellingPrice: 1899,
        mrp: 2299,
        gstPercent: 12,
        stockQty: 3,
        reorderThreshold: 5,
        lastSoldAt: "2026-11-24T19:10:00.000Z",
        created_at: "2026-07-20T10:00:00.000Z",
      },
      {
        id: "var_05_c",
        shop_id: SHOP_ID,
        product_id: "prod_shirt_01",
        size: "XXL (44)",
        color: "Sage Olive",
        sku: "SHR-LIN-XXL-SAG",
        barcode: "8901425002035",
        costPrice: 1250,
        sellingPrice: 1899,
        mrp: 2299,
        gstPercent: 12,
        stockQty: 6,
        reorderThreshold: 3,
        lastSoldAt: "2026-07-10T14:00:00.000Z",
        created_at: "2026-06-05T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-06-05T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_shirt_02",
    shop_id: SHOP_ID,
    name: "Ramraj Pure Cotton Checks Shirt",
    category: "Shirts",
    brand: "Ramraj Cotton",
    hsnCode: "6205",
    description: "Classic South Indian 100% cotton half-sleeve checks shirt.",
    variants: [
      {
        id: "var_06_a",
        shop_id: SHOP_ID,
        product_id: "prod_shirt_02",
        size: "L (40)",
        color: "Navy Checks",
        sku: "SHR-RAM-L40-NAV",
        barcode: "8901425002042",
        costPrice: 680,
        sellingPrice: 995,
        mrp: 1150,
        gstPercent: 5,
        stockQty: 22,
        reorderThreshold: 8,
        lastSoldAt: "2026-11-25T09:20:00.000Z",
        created_at: "2026-08-10T10:00:00.000Z",
      },
      {
        id: "var_06_b",
        shop_id: SHOP_ID,
        product_id: "prod_shirt_02",
        size: "XL (42)",
        color: "Maroon Checks",
        sku: "SHR-RAM-XL42-MAR",
        barcode: "8901425002059",
        costPrice: 680,
        sellingPrice: 995,
        mrp: 1150,
        gstPercent: 5,
        stockQty: 4,
        reorderThreshold: 6,
        lastSoldAt: "2026-11-24T16:40:00.000Z",
        created_at: "2026-08-10T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-08-10T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_shirt_03",
    shop_id: SHOP_ID,
    name: "Louis Philippe Oxford Button-Down",
    category: "Shirts",
    brand: "Louis Philippe",
    hsnCode: "6205",
    description: "Premium executive Oxford cotton full-sleeve shirt.",
    variants: [
      {
        id: "var_07_a",
        shop_id: SHOP_ID,
        product_id: "prod_shirt_03",
        size: "M (39)",
        color: "Powder Blue",
        sku: "SHR-LOU-M39-POW",
        barcode: "8901425002066",
        costPrice: 1380,
        sellingPrice: 2199,
        mrp: 2499,
        gstPercent: 12,
        stockQty: 9,
        reorderThreshold: 4,
        lastSoldAt: "2026-11-22T18:10:00.000Z",
        created_at: "2026-08-15T10:00:00.000Z",
      },
      {
        id: "var_07_b",
        shop_id: SHOP_ID,
        product_id: "prod_shirt_03",
        size: "3XL (46)",
        color: "Charcoal Grey",
        sku: "SHR-LOU-3XL-CHA",
        barcode: "8901425002073",
        costPrice: 1380,
        sellingPrice: 2199,
        mrp: 2499,
        gstPercent: 12,
        stockQty: 4,
        reorderThreshold: 2,
        lastSoldAt: "2026-06-18T11:00:00.000Z",
        created_at: "2026-05-15T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-05-15T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_kurti_01",
    shop_id: SHOP_ID,
    name: "Biba Kalamkari A-Line Cotton Kurti",
    category: "Kurtis",
    brand: "Biba",
    hsnCode: "6204",
    description: "Pedana-inspired Kalamkari block-print breathable daily wear kurti.",
    variants: [
      {
        id: "var_08_a",
        shop_id: SHOP_ID,
        product_id: "prod_kurti_01",
        size: "M",
        color: "Indigo Rust",
        sku: "KUR-BIB-M-IND",
        barcode: "8901425003018",
        costPrice: 720,
        sellingPrice: 1199,
        mrp: 1399,
        gstPercent: 12,
        stockQty: 12,
        reorderThreshold: 5,
        lastSoldAt: "2026-11-25T09:05:00.000Z",
        created_at: "2026-09-01T10:00:00.000Z",
      },
      {
        id: "var_08_b",
        shop_id: SHOP_ID,
        product_id: "prod_kurti_01",
        size: "L",
        color: "Indigo Rust",
        sku: "KUR-BIB-L-IND",
        barcode: "8901425003025",
        costPrice: 720,
        sellingPrice: 1199,
        mrp: 1399,
        gstPercent: 12,
        stockQty: 2,
        reorderThreshold: 5,
        lastSoldAt: "2026-11-24T20:15:00.000Z",
        created_at: "2026-09-01T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-09-01T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_kurti_02",
    shop_id: SHOP_ID,
    name: "Aurelia Chikankari Embroidered Kurta Set",
    category: "Kurtis",
    brand: "Aurelia",
    hsnCode: "6204",
    description: "3-piece cotton-rayon kurta with palazzo and organza dupatta.",
    variants: [
      {
        id: "var_09_a",
        shop_id: SHOP_ID,
        product_id: "prod_kurti_02",
        size: "S",
        color: "Mint Pastel",
        sku: "KUR-AUR-S-MNT",
        barcode: "8901425003032",
        costPrice: 1450,
        sellingPrice: 2299,
        mrp: 2699,
        gstPercent: 12,
        stockQty: 6,
        reorderThreshold: 3,
        lastSoldAt: "2026-11-23T13:45:00.000Z",
        created_at: "2026-09-10T10:00:00.000Z",
      },
      {
        id: "var_09_b",
        shop_id: SHOP_ID,
        product_id: "prod_kurti_02",
        size: "XL",
        color: "Peach Coral",
        sku: "KUR-AUR-XL-PEA",
        barcode: "8901425003049",
        costPrice: 1450,
        sellingPrice: 2299,
        mrp: 2699,
        gstPercent: 12,
        stockQty: 8,
        reorderThreshold: 3,
        lastSoldAt: "2026-11-24T14:20:00.000Z",
        created_at: "2026-09-10T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-09-10T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_kurti_03",
    shop_id: SHOP_ID,
    name: "W Festive Foil-Print Anarkali Kurti",
    category: "Kurtis",
    brand: "W for Woman",
    hsnCode: "6204",
    description: "Flared festive rayon Anarkali with gota patti neckline.",
    variants: [
      {
        id: "var_10_a",
        shop_id: SHOP_ID,
        product_id: "prod_kurti_03",
        size: "XS",
        color: "Emerald Green",
        sku: "KUR-WFEST-XS-EME",
        barcode: "8901425003056",
        costPrice: 1120,
        sellingPrice: 1799,
        mrp: 2099,
        gstPercent: 12,
        stockQty: 5,
        reorderThreshold: 2,
        lastSoldAt: "2026-07-02T16:00:00.000Z",
        created_at: "2026-06-01T10:00:00.000Z",
      },
      {
        id: "var_10_b",
        shop_id: SHOP_ID,
        product_id: "prod_kurti_03",
        size: "M",
        color: "Wine Plum",
        sku: "KUR-WFEST-M-WIN",
        barcode: "8901425003063",
        costPrice: 1120,
        sellingPrice: 1799,
        mrp: 2099,
        gstPercent: 12,
        stockQty: 9,
        reorderThreshold: 4,
        lastSoldAt: "2026-11-24T11:30:00.000Z",
        created_at: "2026-09-12T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-06-01T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_foot_01",
    shop_id: SHOP_ID,
    name: "Metro Ethnic Kolhapuri Block Heels",
    category: "Footwear",
    brand: "Metro Shoes",
    hsnCode: "6403",
    description: "Cushioned wedding & ethnic footwear for saree pairing.",
    variants: [
      {
        id: "var_11_a",
        shop_id: SHOP_ID,
        product_id: "prod_foot_01",
        size: "UK 5",
        color: "Champagne Gold",
        sku: "FTW-MET-UK5-GLD",
        barcode: "8901425004015",
        costPrice: 920,
        sellingPrice: 1490,
        mrp: 1790,
        gstPercent: 12,
        stockQty: 7,
        reorderThreshold: 4,
        lastSoldAt: "2026-11-22T17:45:00.000Z",
        created_at: "2026-08-20T10:00:00.000Z",
      },
      {
        id: "var_11_b",
        shop_id: SHOP_ID,
        product_id: "prod_foot_01",
        size: "UK 8",
        color: "Antique Bronze",
        sku: "FTW-MET-UK8-BRZ",
        barcode: "8901425004022",
        costPrice: 920,
        sellingPrice: 1490,
        mrp: 1790,
        gstPercent: 12,
        stockQty: 3,
        reorderThreshold: 2,
        lastSoldAt: "2026-06-29T13:20:00.000Z",
        created_at: "2026-05-20T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-05-20T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_foot_02",
    shop_id: SHOP_ID,
    name: "Bata Comfit Leather Formal Loafers",
    category: "Footwear",
    brand: "Bata Comfit",
    hsnCode: "6403",
    description: "Memory-foam insole black formal slip-on shoes.",
    variants: [
      {
        id: "var_12_a",
        shop_id: SHOP_ID,
        product_id: "prod_foot_02",
        size: "UK 8",
        color: "Jet Black",
        sku: "FTW-BAT-UK8-BLK",
        barcode: "8901425004039",
        costPrice: 1180,
        sellingPrice: 1899,
        mrp: 2199,
        gstPercent: 12,
        stockQty: 1,
        reorderThreshold: 4,
        lastSoldAt: "2026-11-24T19:50:00.000Z",
        created_at: "2026-08-25T10:00:00.000Z",
      },
      {
        id: "var_12_b",
        shop_id: SHOP_ID,
        product_id: "prod_foot_02",
        size: "UK 9",
        color: "Jet Black",
        sku: "FTW-BAT-UK9-BLK",
        barcode: "8901425004046",
        costPrice: 1180,
        sellingPrice: 1899,
        mrp: 2199,
        gstPercent: 12,
        stockQty: 8,
        reorderThreshold: 4,
        lastSoldAt: "2026-11-23T16:10:00.000Z",
        created_at: "2026-08-25T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-08-25T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_foot_03",
    shop_id: SHOP_ID,
    name: "Paragon Orthocare Daily Sandals",
    category: "Footwear",
    brand: "Paragon",
    hsnCode: "6402",
    description: "Soft EVA arch-support daily comfort sandals under ₹1,000.",
    variants: [
      {
        id: "var_13_a",
        shop_id: SHOP_ID,
        product_id: "prod_foot_03",
        size: "UK 7",
        color: "Tan Brown",
        sku: "FTW-PAR-UK7-TAN",
        barcode: "8901425004053",
        costPrice: 410,
        sellingPrice: 699,
        mrp: 799,
        gstPercent: 5,
        stockQty: 15,
        reorderThreshold: 6,
        lastSoldAt: "2026-11-25T08:30:00.000Z",
        created_at: "2026-09-05T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-09-05T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_kids_01",
    shop_id: SHOP_ID,
    name: "Gini & Jony Boys Pattu Kurta Dhoti Set",
    category: "Kids Wear",
    brand: "Gini & Jony",
    hsnCode: "6203",
    description: "Festive silk-blend boys kurta and velcro dhoti set.",
    variants: [
      {
        id: "var_14_a",
        shop_id: SHOP_ID,
        product_id: "prod_kids_01",
        size: "4-5 Yrs",
        color: "Royal Cream & Gold",
        sku: "KID-GIN-45Y-CRM",
        barcode: "8901425005012",
        costPrice: 640,
        sellingPrice: 999,
        mrp: 1199,
        gstPercent: 5,
        stockQty: 10,
        reorderThreshold: 4,
        lastSoldAt: "2026-11-24T12:15:00.000Z",
        created_at: "2026-09-18T10:00:00.000Z",
      },
      {
        id: "var_14_b",
        shop_id: SHOP_ID,
        product_id: "prod_kids_01",
        size: "6-7 Yrs",
        color: "Saffron Yellow",
        sku: "KID-GIN-67Y-SAF",
        barcode: "8901425005029",
        costPrice: 680,
        sellingPrice: 1099,
        mrp: 1299,
        gstPercent: 12,
        stockQty: 2,
        reorderThreshold: 4,
        lastSoldAt: "2026-11-22T11:10:00.000Z",
        created_at: "2026-09-18T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-09-18T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_kids_02",
    shop_id: SHOP_ID,
    name: "Nauti Nati Girls Pattu Pavadai Set",
    category: "Kids Wear",
    brand: "Nauti Nati",
    hsnCode: "6204",
    description: "Traditional South Indian girls art-silk langa blouse set.",
    variants: [
      {
        id: "var_15_a",
        shop_id: SHOP_ID,
        product_id: "prod_kids_02",
        size: "3-4 Yrs",
        color: "Magenta & Green",
        sku: "KID-NAU-34Y-MAG",
        barcode: "8901425005036",
        costPrice: 820,
        sellingPrice: 1350,
        mrp: 1599,
        gstPercent: 12,
        stockQty: 9,
        reorderThreshold: 4,
        lastSoldAt: "2026-11-23T18:45:00.000Z",
        created_at: "2026-09-22T10:00:00.000Z",
      },
      {
        id: "var_15_b",
        shop_id: SHOP_ID,
        product_id: "prod_kids_02",
        size: "11-12 Yrs",
        color: "Turquoise Gold",
        sku: "KID-NAU-1112-TUR",
        barcode: "8901425005043",
        costPrice: 890,
        sellingPrice: 1450,
        mrp: 1699,
        gstPercent: 12,
        stockQty: 3,
        reorderThreshold: 2,
        lastSoldAt: "2026-07-08T10:30:00.000Z",
        created_at: "2026-05-28T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-05-28T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
  {
    id: "prod_kids_03",
    shop_id: SHOP_ID,
    name: "Allen Solly Junior Cotton Chino Shorts",
    category: "Kids Wear",
    brand: "Allen Solly Junior",
    hsnCode: "6203",
    description: "Soft stretch-cotton casual shorts for boys.",
    variants: [
      {
        id: "var_16_a",
        shop_id: SHOP_ID,
        product_id: "prod_kids_03",
        size: "8-9 Yrs",
        color: "Khaki Beige",
        sku: "KID-ALL-89Y-KHK",
        barcode: "8901425005050",
        costPrice: 440,
        sellingPrice: 749,
        mrp: 899,
        gstPercent: 5,
        stockQty: 14,
        reorderThreshold: 5,
        lastSoldAt: "2026-11-21T16:20:00.000Z",
        created_at: "2026-10-02T10:00:00.000Z",
      },
    ],
    isActive: true,
    created_at: "2026-10-02T10:00:00.000Z",
    updated_at: SEED_NOW,
  },
];

const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: "cust_01",
    shop_id: SHOP_ID,
    name: "Smt. Annapurna Devi",
    phone: "+91 98482 11204",
    address: "MVP Colony Sector 4, Visakhapatnam",
    udharBalance: 4200,
    creditLimit: 15000,
    loyaltyPoints: 680,
    totalSpent: 48600,
    lastVisitAt: "2026-11-25T09:10:00.000Z",
    created_at: "2024-06-12T10:00:00.000Z",
  },
  {
    id: "cust_02",
    shop_id: SHOP_ID,
    name: "Srikanth Varma",
    phone: "+91 99890 34512",
    address: "Seethammadhara, Visakhapatnam",
    udharBalance: 0,
    creditLimit: 20000,
    loyaltyPoints: 940,
    totalSpent: 62300,
    lastVisitAt: "2026-11-25T08:50:00.000Z",
    created_at: "2024-07-05T10:00:00.000Z",
  },
  {
    id: "cust_03",
    shop_id: SHOP_ID,
    name: "Lakshmi Narayana G.",
    phone: "+91 94401 77621",
    address: "Dwaraka Nagar, Visakhapatnam",
    udharBalance: 8500,
    creditLimit: 25000,
    loyaltyPoints: 1210,
    totalSpent: 84200,
    lastVisitAt: "2026-11-23T17:30:00.000Z",
    created_at: "2024-05-20T10:00:00.000Z",
  },
  {
    id: "cust_04",
    shop_id: SHOP_ID,
    name: "Bhavani Prasad Reddy",
    phone: "+91 98661 55432",
    address: "Gajuwaka, Visakhapatnam",
    udharBalance: 1650,
    creditLimit: 10000,
    loyaltyPoints: 320,
    totalSpent: 19800,
    lastVisitAt: "2026-11-22T14:15:00.000Z",
    created_at: "2025-01-14T10:00:00.000Z",
  },
  {
    id: "cust_05",
    shop_id: SHOP_ID,
    name: "Dr. Madhavi Latha",
    phone: "+91 98489 66109",
    address: "Waltair Uplands, Visakhapatnam",
    udharBalance: 0,
    creditLimit: 50000,
    loyaltyPoints: 1840,
    totalSpent: 132500,
    lastVisitAt: "2026-11-24T19:00:00.000Z",
    created_at: "2024-04-15T10:00:00.000Z",
  },
  {
    id: "cust_06",
    shop_id: SHOP_ID,
    name: "Koteswara Rao P.",
    phone: "+91 97011 23890",
    address: "Kancharapalem, Visakhapatnam",
    udharBalance: 2900,
    creditLimit: 10000,
    loyaltyPoints: 215,
    totalSpent: 15400,
    lastVisitAt: "2026-11-19T11:20:00.000Z",
    created_at: "2025-03-08T10:00:00.000Z",
  },
  {
    id: "cust_07",
    shop_id: SHOP_ID,
    name: "Swathi Chowdary",
    phone: "+91 91774 88321",
    address: "Madhurawada, Visakhapatnam",
    udharBalance: 0,
    creditLimit: 15000,
    loyaltyPoints: 510,
    totalSpent: 34900,
    lastVisitAt: "2026-11-25T09:40:00.000Z",
    created_at: "2024-11-21T10:00:00.000Z",
  },
  {
    id: "cust_08",
    shop_id: SHOP_ID,
    name: "Ramesh Babu T.",
    phone: "+91 93931 44019",
    address: "Siripuram, Visakhapatnam",
    udharBalance: 5400,
    creditLimit: 12000,
    loyaltyPoints: 410,
    totalSpent: 29100,
    lastVisitAt: "2026-11-18T18:45:00.000Z",
    created_at: "2025-02-11T10:00:00.000Z",
  },
];

const INITIAL_UDHAR_TRANSACTIONS: UdharTransaction[] = [
  {
    id: "udh_01",
    shop_id: SHOP_ID,
    customer_id: "cust_01",
    sale_id: "sale_today_01",
    type: "credit",
    amount: 4200,
    note: "Balance on Kanchipuram Silk Saree wedding purchase",
    created_by: "usr_owner_01",
    created_at: "2026-11-25T09:10:00.000Z",
  },
  {
    id: "udh_02",
    shop_id: SHOP_ID,
    customer_id: "cust_03",
    type: "credit",
    amount: 12500,
    note: "Diwali family clothing purchase",
    created_by: "usr_owner_01",
    created_at: "2026-11-08T16:30:00.000Z",
  },
  {
    id: "udh_03",
    shop_id: SHOP_ID,
    customer_id: "cust_03",
    type: "payment",
    amount: 4000,
    paymentMode: "UPI",
    note: "Part settlement via GPay",
    created_by: "usr_mgr_02",
    created_at: "2026-11-23T17:30:00.000Z",
  },
  {
    id: "udh_04",
    shop_id: SHOP_ID,
    customer_id: "cust_08",
    type: "credit",
    amount: 5400,
    note: "Formal shirts & trousers credit",
    created_by: "usr_cash_03",
    created_at: "2026-11-18T18:45:00.000Z",
  },
];

const INITIAL_SUPPLIERS: Supplier[] = [
  {
    id: "sup_01",
    shop_id: SHOP_ID,
    name: "Kanchipuram Silk Weavers Co-op",
    contactPerson: "Sundaramoorthy S.",
    phone: "+91 94431 28901",
    email: "orders@kanchiweavers.in",
    address: "42 Gandhi Road, Kanchipuram",
    city: "Kanchipuram",
    gstin: "33AABCK8821D1Z9",
    paymentTermsDays: 30,
    outstandingPayable: 64500,
    categories: ["Sarees"],
    created_at: "2024-04-05T10:00:00.000Z",
  },
  {
    id: "sup_02",
    shop_id: SHOP_ID,
    name: "Tiruppur Cotton Apparels Pvt Ltd",
    contactPerson: "Karthikeyan R.",
    phone: "+91 98422 51090",
    email: "sales@tiruppurcotton.com",
    address: "18 Avinashi Textile Park, Tiruppur",
    city: "Tiruppur",
    gstin: "33AAACT4491F1Z2",
    paymentTermsDays: 45,
    outstandingPayable: 38200,
    categories: ["Shirts", "Kids Wear"],
    created_at: "2024-04-12T10:00:00.000Z",
  },
  {
    id: "sup_03",
    shop_id: SHOP_ID,
    name: "Surat Ethnic & Kurti Hub",
    contactPerson: "Maheshbhai Patel",
    phone: "+91 98250 77412",
    email: "dispatch@suratethnichub.in",
    address: "Ring Road Textile Market, Block C-114",
    city: "Surat",
    gstin: "24AAACS9102L1Z4",
    paymentTermsDays: 30,
    outstandingPayable: 21400,
    categories: ["Kurtis", "Sarees"],
    created_at: "2024-05-01T10:00:00.000Z",
  },
  {
    id: "sup_04",
    shop_id: SHOP_ID,
    name: "Vijayawada Besant Road Wholesale Textiles",
    contactPerson: "Nageswara Rao V.",
    phone: "+91 98480 61234",
    email: "besantwholesale@gmail.com",
    address: "Besant Road, Governorpet",
    city: "Vijayawada",
    gstin: "37AABCV3312M1Z8",
    paymentTermsDays: 15,
    outstandingPayable: 0,
    categories: ["Sarees", "Shirts"],
    created_at: "2024-06-01T10:00:00.000Z",
  },
  {
    id: "sup_05",
    shop_id: SHOP_ID,
    name: "Secunderabad Footwear Distributors",
    contactPerson: "Imran Khan",
    phone: "+91 98491 90334",
    email: "billing@secfootwear.in",
    address: "M.G. Road Wholesale Complex, Secunderabad",
    city: "Hyderabad",
    gstin: "36AAACS7719P1Z1",
    paymentTermsDays: 30,
    outstandingPayable: 15800,
    categories: ["Footwear"],
    created_at: "2024-07-10T10:00:00.000Z",
  },
];

const INITIAL_PURCHASES: Purchase[] = [
  {
    id: "pur_01",
    shop_id: SHOP_ID,
    supplier_id: "sup_01",
    supplierName: "Kanchipuram Silk Weavers Co-op",
    invoiceNumber: "KSW-26-884",
    invoiceDate: "2026-11-18",
    items: [
      {
        id: "pi_01",
        shop_id: SHOP_ID,
        purchase_id: "pur_01",
        product_id: "prod_saree_01",
        variant_id: "var_01_a",
        productName: "Kanchipuram Pure Silk Wedding Saree (Crimson Maroon)",
        sku: "SAR-KAN-625M-CRI",
        qty: 5,
        costPrice: 11200,
        gstPercent: 5,
        taxAmount: 2800,
        lineTotal: 58800,
      },
    ],
    subtotal: 56000,
    totalGst: 2800,
    totalAmount: 58800,
    paidAmount: 25000,
    paymentStatus: "Partial",
    notes: "Wedding season stock replenishment",
    created_at: "2026-11-18T14:20:00.000Z",
  },
  {
    id: "pur_02",
    shop_id: SHOP_ID,
    supplier_id: "sup_02",
    supplierName: "Tiruppur Cotton Apparels Pvt Ltd",
    invoiceNumber: "TCA-26-1420",
    invoiceDate: "2026-11-20",
    items: [
      {
        id: "pi_02",
        shop_id: SHOP_ID,
        purchase_id: "pur_02",
        product_id: "prod_shirt_02",
        variant_id: "var_06_a",
        productName: "Ramraj Pure Cotton Checks Shirt (L Navy)",
        sku: "SHR-RAM-L40-NAV",
        qty: 20,
        costPrice: 680,
        gstPercent: 5,
        taxAmount: 680,
        lineTotal: 14280,
      },
    ],
    subtotal: 13600,
    totalGst: 680,
    totalAmount: 14280,
    paidAmount: 14280,
    paymentStatus: "Paid",
    created_at: "2026-11-20T11:00:00.000Z",
  },
];

const INITIAL_SALES: Sale[] = [
  {
    id: "sale_today_01",
    shop_id: SHOP_ID,
    invoiceNumber: "SLTR-261125-001",
    customer_id: "cust_01",
    customerName: "Smt. Annapurna Devi",
    customerPhone: "+91 98482 11204",
    items: [
      {
        id: "si_01",
        shop_id: SHOP_ID,
        sale_id: "sale_today_01",
        product_id: "prod_saree_01",
        variant_id: "var_01_b",
        productName: "Kanchipuram Pure Silk Wedding Saree",
        variantLabel: "6.25m · Peacock Blue",
        sku: "SAR-KAN-625M-PEA",
        qty: 1,
        unitPrice: 15200,
        mrp: 16900,
        discountPercent: 0,
        discountAmount: 0,
        taxableAmount: 14476.19,
        gstPercent: 5,
        cgst: 361.9,
        sgst: 361.91,
        lineTotal: 15200,
      },
    ],
    subtotal: 14476.19,
    totalDiscount: 0,
    cgstTotal: 361.9,
    sgstTotal: 361.91,
    roundOff: 0,
    grandTotal: 15200,
    paymentMethod: "Split",
    upiRef: "UPI63301849201",
    amountPaid: 11000,
    udharAmount: 4200,
    cashierId: "usr_owner_01",
    cashierName: "Venkateswara Rao K.",
    status: "Completed",
    notes: "₹11,000 paid via UPI, ₹4,200 on Udhar",
    created_at: `${SEED_TODAY}T09:10:00.000Z`,
  },
  {
    id: "sale_today_02",
    shop_id: SHOP_ID,
    invoiceNumber: "SLTR-261125-002",
    customer_id: "cust_02",
    customerName: "Srikanth Varma",
    customerPhone: "+91 99890 34512",
    items: [
      {
        id: "si_02",
        shop_id: SHOP_ID,
        sale_id: "sale_today_02",
        product_id: "prod_shirt_01",
        variant_id: "var_05_a",
        productName: "Linen Club Slim Fit Formal Shirt",
        variantLabel: "M (39) · Crisp White",
        sku: "SHR-LIN-M39-WHT",
        qty: 2,
        unitPrice: 1899,
        mrp: 2299,
        discountPercent: 5,
        discountAmount: 189.9,
        taxableAmount: 3221.52,
        gstPercent: 12,
        cgst: 193.29,
        sgst: 193.29,
        lineTotal: 3608.1,
      },
      {
        id: "si_03",
        shop_id: SHOP_ID,
        sale_id: "sale_today_02",
        product_id: "prod_foot_03",
        variant_id: "var_13_a",
        productName: "Paragon Orthocare Daily Sandals",
        variantLabel: "UK 7 · Tan Brown",
        sku: "FTW-PAR-UK7-TAN",
        qty: 1,
        unitPrice: 699,
        mrp: 799,
        discountPercent: 0,
        discountAmount: 0,
        taxableAmount: 665.71,
        gstPercent: 5,
        cgst: 16.64,
        sgst: 16.65,
        lineTotal: 699,
      },
    ],
    subtotal: 3887.23,
    totalDiscount: 189.9,
    cgstTotal: 209.93,
    sgstTotal: 209.94,
    roundOff: -0.1,
    grandTotal: 4307,
    paymentMethod: "UPI",
    upiRef: "UPI63301855110",
    amountPaid: 4307,
    udharAmount: 0,
    cashierId: "usr_cash_03",
    cashierName: "Sai Kiran P.",
    status: "Completed",
    created_at: `${SEED_TODAY}T08:50:00.000Z`,
  },
  {
    id: "sale_today_03",
    shop_id: SHOP_ID,
    invoiceNumber: "SLTR-261125-003",
    customer_id: "cust_07",
    customerName: "Swathi Chowdary",
    customerPhone: "+91 91774 88321",
    items: [
      {
        id: "si_04",
        shop_id: SHOP_ID,
        sale_id: "sale_today_03",
        product_id: "prod_saree_03",
        variant_id: "var_03_a",
        productName: "Mangalagiri Cotton Daily Wear Saree",
        variantLabel: "6.2m · Mustard & Teal",
        sku: "SAR-MAN-62M-MUS",
        qty: 2,
        unitPrice: 1450,
        mrp: 1650,
        discountPercent: 0,
        discountAmount: 0,
        taxableAmount: 2761.9,
        gstPercent: 5,
        cgst: 69.05,
        sgst: 69.05,
        lineTotal: 2900,
      },
      {
        id: "si_05",
        shop_id: SHOP_ID,
        sale_id: "sale_today_03",
        product_id: "prod_kurti_01",
        variant_id: "var_08_a",
        productName: "Biba Kalamkari A-Line Cotton Kurti",
        variantLabel: "M · Indigo Rust",
        sku: "KUR-BIB-M-IND",
        qty: 1,
        unitPrice: 1199,
        mrp: 1399,
        discountPercent: 0,
        discountAmount: 0,
        taxableAmount: 1070.54,
        gstPercent: 12,
        cgst: 64.23,
        sgst: 64.23,
        lineTotal: 1199,
      },
    ],
    subtotal: 3832.44,
    totalDiscount: 0,
    cgstTotal: 133.28,
    sgstTotal: 133.28,
    roundOff: 0,
    grandTotal: 4099,
    paymentMethod: "Cash",
    amountPaid: 4099,
    udharAmount: 0,
    cashierId: "usr_mgr_02",
    cashierName: "Padmavathi Devi M.",
    status: "Completed",
    created_at: `${SEED_TODAY}T09:40:00.000Z`,
  },
  {
    id: "sale_prev_01",
    shop_id: SHOP_ID,
    invoiceNumber: "SLTR-261124-014",
    customer_id: "cust_05",
    customerName: "Dr. Madhavi Latha",
    customerPhone: "+91 98489 66109",
    items: [
      {
        id: "si_06",
        shop_id: SHOP_ID,
        sale_id: "sale_prev_01",
        product_id: "prod_saree_01",
        variant_id: "var_01_a",
        productName: "Kanchipuram Pure Silk Wedding Saree",
        variantLabel: "6.25m · Crimson Maroon",
        sku: "SAR-KAN-625M-CRI",
        qty: 1,
        unitPrice: 14850,
        mrp: 16500,
        discountPercent: 0,
        discountAmount: 0,
        taxableAmount: 14142.86,
        gstPercent: 5,
        cgst: 353.57,
        sgst: 353.57,
        lineTotal: 14850,
      },
    ],
    subtotal: 14142.86,
    totalDiscount: 0,
    cgstTotal: 353.57,
    sgstTotal: 353.57,
    roundOff: 0,
    grandTotal: 14850,
    paymentMethod: "Card",
    amountPaid: 14850,
    udharAmount: 0,
    cashierId: "usr_owner_01",
    cashierName: "Venkateswara Rao K.",
    status: "Completed",
    created_at: "2026-11-24T19:00:00.000Z",
  },
  {
    id: "sale_prev_02",
    shop_id: SHOP_ID,
    invoiceNumber: "SLTR-261124-013",
    customerName: "Walk-in Customer",
    items: [
      {
        id: "si_07",
        shop_id: SHOP_ID,
        sale_id: "sale_prev_02",
        product_id: "prod_foot_02",
        variant_id: "var_12_a",
        productName: "Bata Comfit Leather Formal Loafers",
        variantLabel: "UK 8 · Jet Black",
        sku: "FTW-BAT-UK8-BLK",
        qty: 1,
        unitPrice: 1899,
        mrp: 2199,
        discountPercent: 0,
        discountAmount: 0,
        taxableAmount: 1695.54,
        gstPercent: 12,
        cgst: 101.73,
        sgst: 101.73,
        lineTotal: 1899,
      },
    ],
    subtotal: 1695.54,
    totalDiscount: 0,
    cgstTotal: 101.73,
    sgstTotal: 101.73,
    roundOff: 0,
    grandTotal: 1899,
    paymentMethod: "Cash",
    amountPaid: 1899,
    udharAmount: 0,
    cashierId: "usr_cash_03",
    cashierName: "Sai Kiran P.",
    status: "Completed",
    created_at: "2026-11-24T17:15:00.000Z",
  },
];

const INITIAL_TAILORING_JOBS: TailoringJob[] = [
  {
    id: "tail_01",
    shop_id: SHOP_ID,
    ticketNumber: "TLR-1041",
    customer_id: "cust_01",
    customerName: "Smt. Annapurna Devi",
    customerPhone: "+91 98482 11204",
    sale_id: "sale_today_01",
    garmentDescription: "Kanchipuram Peacock Blue Saree - Fall, Pico & Blouse Maggam",
    type: "fall-pico",
    status: "Pending",
    tailorName: "Master Srinivas",
    measurements: "Blouse Bust 38\", Length 14.5\", Elbow sleeve",
    notes: "Urgent wedding function on 27 Nov",
    charges: 650,
    advancePaid: 300,
    balanceDue: 350,
    dueDate: "2026-11-26",
    created_at: `${SEED_TODAY}T09:15:00.000Z`,
  },
  {
    id: "tail_02",
    shop_id: SHOP_ID,
    ticketNumber: "TLR-1040",
    customer_id: "cust_05",
    customerName: "Dr. Madhavi Latha",
    customerPhone: "+91 98489 66109",
    sale_id: "sale_prev_01",
    garmentDescription: "Crimson Maroon Silk Blouse Maggam Bridal Zardosi Border",
    type: "maggam",
    status: "Ready",
    tailorName: "Karigar Saleem",
    measurements: "Bust 36\", Waist 30\", Deep boat neck",
    charges: 2800,
    advancePaid: 1500,
    balanceDue: 1300,
    dueDate: "2026-11-25",
    created_at: "2026-11-22T11:30:00.000Z",
  },
  {
    id: "tail_03",
    shop_id: SHOP_ID,
    ticketNumber: "TLR-1039",
    customer_id: "cust_02",
    customerName: "Srikanth Varma",
    customerPhone: "+91 99890 34512",
    garmentDescription: "Linen Club Formal Shirt Sleeve Shortening & Waist Taper",
    type: "fitting",
    status: "Pending",
    tailorName: "Master Raju",
    measurements: "Sleeve -1.25\", Slim waist taper",
    charges: 250,
    advancePaid: 250,
    balanceDue: 0,
    dueDate: "2026-11-25",
    created_at: `${SEED_TODAY}T08:55:00.000Z`,
  },
  {
    id: "tail_04",
    shop_id: SHOP_ID,
    ticketNumber: "TLR-1036",
    customer_id: "cust_04",
    customerName: "Bhavani Prasad Reddy",
    customerPhone: "+91 98661 55432",
    garmentDescription: "2 Cotton Trousers Hemming",
    type: "hemming",
    status: "Delivered",
    tailorName: "Master Raju",
    measurements: "Inseam 30.5\"",
    charges: 160,
    advancePaid: 160,
    balanceDue: 0,
    dueDate: "2026-11-23",
    deliveredAt: "2026-11-23T18:10:00.000Z",
    created_at: "2026-11-22T14:20:00.000Z",
  },
];

const INITIAL_EXPENSES: Expense[] = [
  {
    id: "exp_01",
    shop_id: SHOP_ID,
    category: "chai",
    amount: 140,
    description: "Morning tea & snacks for 5 floor staff & customers",
    paymentMode: "Cash",
    paidTo: "Jagadamba Tea Stall",
    recordedBy: "Sai Kiran P.",
    date: SEED_TODAY,
    created_at: `${SEED_TODAY}T09:30:00.000Z`,
  },
  {
    id: "exp_02",
    shop_id: SHOP_ID,
    category: "transport",
    amount: 450,
    description: "Auto & parcel unloading from RTC Complex parcel office (Surat saree bales)",
    paymentMode: "Cash",
    paidTo: "Ravi Auto",
    recordedBy: "Padmavathi Devi M.",
    date: SEED_TODAY,
    created_at: `${SEED_TODAY}T08:40:00.000Z`,
  },
  {
    id: "exp_03",
    shop_id: SHOP_ID,
    category: "staff advance",
    amount: 1500,
    description: "Festival advance to Sales Executive Satyanarayana",
    paymentMode: "UPI",
    paidTo: "Satyanarayana",
    recordedBy: "Venkateswara Rao K.",
    date: "2026-11-24",
    created_at: "2026-11-24T17:00:00.000Z",
  },
  {
    id: "exp_04",
    shop_id: SHOP_ID,
    category: "electricity",
    amount: 6420,
    description: "APEPDCL Commercial Showroom Bill - November",
    paymentMode: "Bank",
    paidTo: "APEPDCL",
    receiptRef: "APEPDCL-VSP-99210",
    recordedBy: "Venkateswara Rao K.",
    date: "2026-11-21",
    created_at: "2026-11-21T11:15:00.000Z",
  },
  {
    id: "exp_05",
    shop_id: SHOP_ID,
    category: "tailoring",
    amount: 850,
    description: "Silk matching threads, falls & zari rolls bulk purchase",
    paymentMode: "Cash",
    paidTo: "Poorna Market Tailoring Needs",
    recordedBy: "Padmavathi Devi M.",
    date: "2026-11-23",
    created_at: "2026-11-23T12:30:00.000Z",
  },
];

const INITIAL_AUTOMATION_RULES: AutomationRule[] = [
  {
    id: "rule_01",
    shop_id: SHOP_ID,
    name: "Low Stock Supplier Reorder Alert",
    description: "Notify owner & draft PO when variant stock drops below reorder threshold.",
    trigger: "low_stock",
    channel: "WhatsApp",
    conditionValue: 3,
    isEnabled: true,
    lastTriggeredAt: `${SEED_TODAY}T09:12:00.000Z`,
    executionCount: 14,
    created_at: "2026-06-01T10:00:00.000Z",
  },
  {
    id: "rule_02",
    shop_id: SHOP_ID,
    name: "Tailoring Ready WhatsApp Ping",
    description: "Automatically send pickup reminder with balance due when job status turns Ready.",
    trigger: "tailoring_ready",
    channel: "WhatsApp",
    isEnabled: true,
    lastTriggeredAt: "2026-11-24T18:05:00.000Z",
    executionCount: 42,
    created_at: "2026-06-01T10:00:00.000Z",
  },
  {
    id: "rule_03",
    shop_id: SHOP_ID,
    name: "Udhar Overdue Gentle Reminder",
    description: "Send polite payment reminder with UPI QR link for Udhar balances older than 15 days.",
    trigger: "udhar_overdue",
    channel: "WhatsApp",
    conditionValue: 15,
    isEnabled: true,
    lastTriggeredAt: "2026-11-23T10:00:00.000Z",
    executionCount: 9,
    created_at: "2026-07-01T10:00:00.000Z",
  },
  {
    id: "rule_04",
    shop_id: SHOP_ID,
    name: "Dead Size Clearance Suggestion",
    description: "Flag sizes unsold for 90+ days and recommend 15-20% bundle markdown.",
    trigger: "dead_stock",
    channel: "In-App",
    conditionValue: 90,
    isEnabled: true,
    lastTriggeredAt: `${SEED_TODAY}T08:00:00.000Z`,
    executionCount: 6,
    created_at: "2026-08-01T10:00:00.000Z",
  },
  {
    id: "rule_05",
    shop_id: SHOP_ID,
    name: "9:30 PM Daily EOD Owner Summary",
    description: "Send total cash, UPI, expenses, and drawer variance report to Owner at closing.",
    trigger: "eod_summary",
    channel: "WhatsApp",
    isEnabled: false,
    lastTriggeredAt: "2026-11-24T21:30:00.000Z",
    executionCount: 28,
    created_at: "2026-06-01T10:00:00.000Z",
  },
];

const INITIAL_VOICE_LOGS: VoiceAuditLog[] = [
  {
    id: "vlog_01",
    shop_id: SHOP_ID,
    user_id: "usr_owner_01",
    transcript: "Record ₹140 chai expense paid in cash",
    detectedIntent: "ADD_EXPENSE",
    entities: { category: "chai", amount: 140, paymentMode: "Cash" },
    actionTaken: "Recorded ₹140 chai expense under Cash",
    status: "Executed",
    confidence: 0.96,
    created_at: `${SEED_TODAY}T09:30:00.000Z`,
  },
  {
    id: "vlog_02",
    shop_id: SHOP_ID,
    user_id: "usr_mgr_02",
    transcript: "Check stock for Kanchipuram Peacock Blue saree",
    detectedIntent: "CHECK_STOCK",
    entities: { product: "Kanchipuram Pure Silk Wedding Saree", color: "Peacock Blue" },
    actionTaken: "Returned 2 units remaining (Below threshold 3)",
    status: "Executed",
    confidence: 0.94,
    created_at: `${SEED_TODAY}T09:15:00.000Z`,
  },
];

const INITIAL_EOD_RECONCILIATIONS: EODReconciliation[] = [
  {
    id: "eod_01",
    shop_id: SHOP_ID,
    date: "2026-11-24",
    openingCash: 5000,
    cashSales: 18450,
    upiSales: 24300,
    cardSales: 14850,
    udharSales: 2200,
    udharRecoveredCash: 1500,
    udharRecoveredUpi: 3000,
    cashExpenses: 620,
    expectedClosingCash: 24330,
    actualClosingCash: 24300,
    variance: -30,
    closedBy: "Venkateswara Rao K.",
    notes: "₹30 minor change rounding difference",
    closedAt: "2026-11-24T21:35:00.000Z",
  },
];

function computeInventoryAlerts(products: Product[]): {
  lowStockItems: LowStockAlertItem[];
  deadSizeItems: DeadSizeAlertItem[];
} {
  const lowStockItems: LowStockAlertItem[] = [];
  const deadSizeItems: DeadSizeAlertItem[] = [];
  const referenceTime = new Date(`${SEED_TODAY}T12:00:00.000Z`).getTime();

  for (const product of products) {
    if (!product.isActive) continue;
    for (const variant of product.variants) {
      if (variant.stockQty <= variant.reorderThreshold) {
        lowStockItems.push({
          product,
          variant,
          deficit: Math.max(1, variant.reorderThreshold - variant.stockQty + 2),
        });
      }

      if (variant.stockQty > 0 && variant.lastSoldAt) {
        const lastSoldTime = new Date(variant.lastSoldAt).getTime();
        const daysUnsold = Math.floor(
          (referenceTime - lastSoldTime) / (1000 * 60 * 60 * 24)
        );
        if (daysUnsold >= 90) {
          deadSizeItems.push({
            product,
            variant,
            daysUnsold,
            tiedUpCapital: variant.costPrice * variant.stockQty,
          });
        }
      }
    }
  }

  return { lowStockItems, deadSizeItems };
}

function isSameBusinessDay(isoOrDate: string): boolean {
  const currentDay = new Date().toISOString().slice(0, 10);
  return isoOrDate.startsWith(SEED_TODAY) || isoOrDate.startsWith(currentDay);
}

function computeKPIs(state: {
  shopId: string;
  todaySales: Sale[];
  expenses: Expense[];
  customers: Customer[];
  lowStockItems: LowStockAlertItem[];
  deadSizeItems: DeadSizeAlertItem[];
  tailoringJobs: TailoringJob[];
}): DashboardKPIs {
  const completedToday = state.todaySales.filter(
    (s) => s.status === "Completed"
  );
  const todaySalesTotal = completedToday.reduce(
    (sum, s) => sum + s.grandTotal,
    0
  );
  const todayBillsCount = completedToday.length;
  const avgBillValue =
    todayBillsCount > 0 ? Math.round(todaySalesTotal / todayBillsCount) : 0;

  const todayExpenses = state.expenses.filter((e) => isSameBusinessDay(e.date));
  const todayExpensesTotal = todayExpenses.reduce(
    (sum, e) => sum + e.amount,
    0
  );

  const cashSalesToday = completedToday
    .filter((s) => s.paymentMethod === "Cash")
    .reduce((sum, s) => sum + s.amountPaid, 0);
  const cashExpensesToday = todayExpenses
    .filter((e) => e.paymentMode === "Cash")
    .reduce((sum, e) => sum + e.amount, 0);

  const upiCollectionToday = completedToday
    .filter((s) => s.paymentMethod === "UPI" || s.paymentMethod === "Split")
    .reduce((sum, s) => sum + s.amountPaid, 0);

  const pendingUdharTotal = state.customers.reduce(
    (sum, c) => sum + c.udharBalance,
    0
  );

  const pendingTailoringCount = state.tailoringJobs.filter(
    (j) => j.status !== "Delivered"
  ).length;

  return {
    shop_id: state.shopId,
    date: SEED_TODAY,
    todaySalesTotal,
    todayBillsCount,
    avgBillValue,
    todayExpensesTotal,
    netCashInDrawer: 5000 + cashSalesToday - cashExpensesToday,
    upiCollectionToday,
    pendingUdharTotal,
    lowStockCount: state.lowStockItems.length,
    deadSizeCount: state.deadSizeItems.length,
    pendingTailoringCount,
    salesGrowthPercent: 14.8,
  };
}

export interface CreateSaleInput {
  customer_id?: string;
  customerName?: string;
  customerPhone?: string;
  items: Omit<SaleItem, "id" | "shop_id" | "sale_id">[];
  paymentMethod: Sale["paymentMethod"];
  upiRef?: string;
  amountPaid?: number;
  notes?: string;
}

export interface NyeeStoreState {
  // UI Navigation / Global Search
  sidebarCollapsed: boolean;
  globalSearch: string;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setGlobalSearch: (query: string) => void;

  // Auth Slice
  auth: {
    currentUser: User | null;
    currentShop: Shop;
    users: User[];
    isAuthenticated: boolean;
    login: (emailOrPhone: string, pin?: string) => boolean;
    logout: () => void;
    switchRole: (role: UserRole) => void;
    updateShop: (updates: Partial<Shop>) => void;
  };

  // Products Slice
  products: {
    list: Product[];
    addProduct: (
      product: Omit<Product, "id" | "shop_id" | "created_at" | "updated_at">
    ) => Product;
    updateProduct: (id: string, updates: Partial<Product>) => void;
    searchProducts: (query: string) => Product[];
  };

  // Sales Slice
  sales: {
    todaySales: Sale[];
    history: Sale[];
    createSale: (input: CreateSaleInput, skipDbSync?: boolean) => Sale;
    getSalesHistory: (filter?: {
      paymentMethod?: Sale["paymentMethod"];
      search?: string;
    }) => Sale[];
  };

  // Customers Slice
  customers: {
    list: Customer[];
    udharTransactions: UdharTransaction[];
    addCustomer: (
      customer: Omit<
        Customer,
        "id" | "shop_id" | "created_at" | "loyaltyPoints" | "totalSpent"
      >
    ) => Customer;
    recordUdharPayment: (
      customerId: string,
      amount: number,
      paymentMode: "Cash" | "UPI" | "Card",
      note?: string,
      skipDbSync?: boolean
    ) => void;
    getUdharBalance: (customerId: string) => number;
  };

  // Inventory Slice
  inventory: {
    lowStockItems: LowStockAlertItem[];
    deadSizeItems: DeadSizeAlertItem[];
    updateStock: (
      productId: string,
      variantId: string,
      deltaQty: number,
      skipDbSync?: boolean
    ) => void;
  };

  // Expenses Slice
  expenses: {
    list: Expense[];
    addExpense: (
      expense: Omit<Expense, "id" | "shop_id" | "created_at">,
      skipDbSync?: boolean
    ) => Expense;
    getDailyTotal: (date?: string) => number;
  };

  // Suppliers Slice
  suppliers: {
    list: Supplier[];
    purchases: Purchase[];
    addSupplier: (
      supplier: Omit<Supplier, "id" | "shop_id" | "created_at">
    ) => Supplier;
    addPurchase: (
      purchase: Omit<Purchase, "id" | "shop_id" | "created_at">
    ) => Purchase;
  };

  // Tailoring Slice
  tailoring: {
    jobs: TailoringJob[];
    addJob: (
      job: Omit<
        TailoringJob,
        "id" | "shop_id" | "ticketNumber" | "balanceDue" | "created_at"
      >
    ) => TailoringJob;
    updateJobStatus: (jobId: string, status: TailoringJobStatus) => void;
  };

  // Automation & Voice Audit Logs
  automation: {
    rules: AutomationRule[];
    voiceLogs: VoiceAuditLog[];
    toggleRule: (ruleId: string) => void;
    addVoiceLog: (
      log: Omit<VoiceAuditLog, "id" | "shop_id" | "created_at">
    ) => void;
  };

  // Dashboard Slice
  dashboard: {
    kpis: DashboardKPIs;
    eodHistory: EODReconciliation[];
    refreshDashboard: () => void;
    saveEODReconciliation: (
      reconciliation: Omit<EODReconciliation, "id" | "shop_id" | "closedAt">
    ) => void;
  };

  // Voice Slice
  voice: {
    isListening: boolean;
    transcript: string;
    lastIntent: string | null;
    confirmationPending: {
      intent: string;
      summary: string;
      payload: Record<string, unknown>;
    } | null;
    setListening: (listening: boolean) => void;
    setTranscript: (transcript: string) => void;
    setLastIntent: (intent: string | null) => void;
    setConfirmationPending: (
      pending: NyeeStoreState["voice"]["confirmationPending"]
    ) => void;
    resetVoice: () => void;
  };

  // Voice Drawer & Language UI State
  voiceDrawerOpen: boolean;
  voiceStatus: VoiceStatus;
  voiceLanguage: VoiceLanguage;
  voiceAutoExecute: boolean;
  voiceHistory: VoiceInteraction[];
  setVoiceDrawerOpen: (open: boolean) => void;
  setVoiceStatus: (status: VoiceStatus) => void;
  setVoiceLanguage: (lang: VoiceLanguage) => void;
  setVoiceAutoExecute: (auto: boolean) => void;
  addVoiceInteraction: (item: Omit<VoiceInteraction, "timestamp"> & { timestamp?: string }) => void;
  updateLatestVoiceInteractionStatus: (
    id: string,
    status: VoiceInteraction["status"],
    responseText?: string,
    dataCards?: VoiceDataCard[]
  ) => void;

  // Data Source & Supabase Hydration
  dataSource: "local-demo" | "supabase";
  supabaseHydrated: boolean;
  hydrateFromSupabase: (data: HydratedSupabaseData) => void;
}

export type VoiceLanguage = "en-IN" | "te-IN";
export type VoiceStatus =
  | "idle"
  | "listening"
  | "processing"
  | "executing"
  | "speaking"
  | "completed"
  | "error";

export interface VoiceDataCard {
  id?: string;
  title: string;
  subtitle?: string;
  value?: string;
  badge?: string;
  badgeTone?: "green" | "amber" | "rose" | "blue" | "slate";
  metrics?: { label: string; value: string }[];
}

export interface VoiceInteraction {
  id: string;
  transcript: string;
  language: VoiceLanguage;
  intent: string;
  intentLabel: string;
  responseText: string;
  requiresConfirmation: boolean;
  status: "executed" | "pending_confirmation" | "confirmed" | "cancelled" | "error";
  dataCards?: VoiceDataCard[];
  timestamp: string;
}

export type NyeeState = NyeeStoreState;

const initialAlerts = computeInventoryAlerts(INITIAL_PRODUCTS);
const initialTodaySales = INITIAL_SALES.filter((s) =>
  s.created_at.startsWith(SEED_TODAY)
);
const initialKPIs = computeKPIs({
  shopId: SHOP_ID,
  todaySales: initialTodaySales,
  expenses: INITIAL_EXPENSES,
  customers: INITIAL_CUSTOMERS,
  lowStockItems: initialAlerts.lowStockItems,
  deadSizeItems: initialAlerts.deadSizeItems,
  tailoringJobs: INITIAL_TAILORING_JOBS,
});

export const useNyeeStore = create<NyeeStoreState>((set, get) => ({
  sidebarCollapsed: false,
  globalSearch: "",
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setGlobalSearch: (query) => set({ globalSearch: query }),

  auth: {
    currentUser: INITIAL_USERS[0],
    currentShop: INITIAL_SHOP,
    users: INITIAL_USERS,
    isAuthenticated: true,
    login: (emailOrPhone, pin) => {
      const normalized = emailOrPhone.trim().toLowerCase();
      const matched = get().auth.users.find(
        (u) =>
          u.email.toLowerCase() === normalized ||
          u.phone.replace(/\s+/g, "") === normalized.replace(/\s+/g, "")
      );
      if (!matched) return false;
      if (pin && matched.pin && matched.pin !== pin) return false;
      set((state) => ({
        auth: {
          ...state.auth,
          currentUser: matched,
          isAuthenticated: true,
        },
      }));
      return true;
    },
    logout: () => {
      set((state) => ({
        auth: {
          ...state.auth,
          currentUser: null,
          isAuthenticated: false,
        },
      }));
    },
    switchRole: (role) => {
      const targetUser =
        get().auth.users.find((u) => u.role === role) ?? get().auth.users[0];
      set((state) => ({
        auth: {
          ...state.auth,
          currentUser: targetUser,
          isAuthenticated: true,
        },
      }));
    },
    updateShop: (updates) => {
      const state = get();
      set((prev) => ({
        auth: {
          ...prev.auth,
          currentShop: {
            ...prev.auth.currentShop,
            ...updates,
            updated_at: new Date().toISOString(),
          },
        },
      }));
      if (state.dataSource === "supabase") {
        void dbUpdateShop(state.auth.currentShop.id, updates);
      }
    },
  },

  products: {
    list: INITIAL_PRODUCTS,
    addProduct: (input) => {
      const now = new Date().toISOString();
      const productId = `prod_${uuidv4().slice(0, 8)}`;
      const variants: ProductVariant[] = input.variants.map((v) => ({
        ...v,
        id: v.id || `var_${uuidv4().slice(0, 8)}`,
        shop_id: SHOP_ID,
        product_id: productId,
        created_at: v.created_at || now,
      }));
      const newProduct: Product = {
        ...input,
        id: productId,
        shop_id: SHOP_ID,
        variants,
        created_at: now,
        updated_at: now,
      };
      set((state) => {
        const updatedList = [newProduct, ...state.products.list];
        const alerts = computeInventoryAlerts(updatedList);
        return {
          products: { ...state.products, list: updatedList },
          inventory: { ...state.inventory, ...alerts },
        };
      });
      get().dashboard.refreshDashboard();
      if (get().dataSource === "supabase") {
        void dbInsertProductWithVariants(get().auth.currentShop.id, input);
      }
      return newProduct;
    },
    updateProduct: (id, updates) => {
      const now = new Date().toISOString();
      set((state) => {
        const updatedList = state.products.list.map((p) =>
          p.id === id ? { ...p, ...updates, updated_at: now } : p
        );
        const alerts = computeInventoryAlerts(updatedList);
        return {
          products: { ...state.products, list: updatedList },
          inventory: { ...state.inventory, ...alerts },
        };
      });
      get().dashboard.refreshDashboard();
    },
    searchProducts: (query) => {
      const q = query.trim().toLowerCase();
      const list = get().products.list;
      if (!q) return list;
      return list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.hsnCode.includes(q) ||
          p.variants.some(
            (v) =>
              v.sku.toLowerCase().includes(q) ||
              v.barcode.includes(q) ||
              v.color.toLowerCase().includes(q) ||
              v.size.toLowerCase().includes(q)
          )
      );
    },
  },

  sales: {
    todaySales: initialTodaySales,
    history: INITIAL_SALES,
    createSale: (input, skipDbSync) => {
      const now = new Date().toISOString();
      const state = get();
      const cashier = state.auth.currentUser ?? INITIAL_USERS[0];
      const saleId = `sale_${uuidv4().slice(0, 8)}`;

      const items: SaleItem[] = input.items.map((item) => ({
        ...item,
        id: `si_${uuidv4().slice(0, 8)}`,
        shop_id: SHOP_ID,
        sale_id: saleId,
      }));

      const subtotal = Number(
        items.reduce((sum, i) => sum + i.taxableAmount, 0).toFixed(2)
      );
      const totalDiscount = Number(
        items.reduce((sum, i) => sum + i.discountAmount, 0).toFixed(2)
      );
      const cgstTotal = Number(
        items.reduce((sum, i) => sum + i.cgst, 0).toFixed(2)
      );
      const sgstTotal = Number(
        items.reduce((sum, i) => sum + i.sgst, 0).toFixed(2)
      );
      const rawTotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
      const grandTotal = Math.round(rawTotal);
      const roundOff = Number((grandTotal - rawTotal).toFixed(2));

      const amountPaid =
        input.paymentMethod === "Udhar"
          ? 0
          : input.amountPaid ?? grandTotal;
      const udharAmount = Math.max(0, grandTotal - amountPaid);

      const invoiceNum = `SLTR-${now.slice(2, 10).replace(/-/g, "")}-${String(
        state.sales.todaySales.length + 1
      ).padStart(3, "0")}`;

      const newSale: Sale = {
        id: saleId,
        shop_id: SHOP_ID,
        invoiceNumber: invoiceNum,
        customer_id: input.customer_id,
        customerName: input.customerName ?? "Walk-in Customer",
        customerPhone: input.customerPhone,
        items,
        subtotal,
        totalDiscount,
        cgstTotal,
        sgstTotal,
        roundOff,
        grandTotal,
        paymentMethod: input.paymentMethod,
        upiRef: input.upiRef,
        amountPaid,
        udharAmount,
        cashierId: cashier.id,
        cashierName: cashier.name,
        status: "Completed",
        notes: input.notes,
        created_at: now,
      };

      set((prev) => {
        // Deduct variant stock & update lastSoldAt
        const updatedProducts = prev.products.list.map((product) => {
          const relevantItems = items.filter(
            (it) => it.product_id === product.id
          );
          if (relevantItems.length === 0) return product;
          return {
            ...product,
            updated_at: now,
            variants: product.variants.map((variant) => {
              const soldQty = relevantItems
                .filter((it) => it.variant_id === variant.id)
                .reduce((acc, it) => acc + it.qty, 0);
              if (soldQty === 0) return variant;
              return {
                ...variant,
                stockQty: Math.max(0, variant.stockQty - soldQty),
                lastSoldAt: now,
              };
            }),
          };
        });

        const alerts = computeInventoryAlerts(updatedProducts);

        // Update customer totals / Udhar if linked
        let updatedCustomers = prev.customers.list;
        let updatedUdharTxns = prev.customers.udharTransactions;
        if (input.customer_id) {
          updatedCustomers = prev.customers.list.map((cust) => {
            if (cust.id !== input.customer_id) return cust;
            return {
              ...cust,
              totalSpent: cust.totalSpent + grandTotal,
              udharBalance: cust.udharBalance + udharAmount,
              loyaltyPoints: cust.loyaltyPoints + Math.floor(grandTotal / 100),
              lastVisitAt: now,
            };
          });
          if (udharAmount > 0) {
            updatedUdharTxns = [
              {
                id: `udh_${uuidv4().slice(0, 8)}`,
                shop_id: SHOP_ID,
                customer_id: input.customer_id,
                sale_id: saleId,
                type: "credit",
                amount: udharAmount,
                note: `Invoice ${invoiceNum}`,
                created_by: cashier.id,
                created_at: now,
              },
              ...prev.customers.udharTransactions,
            ];
          }
        }

        return {
          products: { ...prev.products, list: updatedProducts },
          inventory: { ...prev.inventory, ...alerts },
          customers: {
            ...prev.customers,
            list: updatedCustomers,
            udharTransactions: updatedUdharTxns,
          },
          sales: {
            ...prev.sales,
            todaySales: [newSale, ...prev.sales.todaySales],
            history: [newSale, ...prev.sales.history],
          },
        };
      });

      get().dashboard.refreshDashboard();
      if (!skipDbSync && get().dataSource === "supabase") {
        void dbCreateSaleAtomic({
          customerId: newSale.customer_id,
          invoiceNumber: newSale.invoiceNumber,
          paymentMode: newSale.paymentMethod,
          items: newSale.items.map((item) => ({
            variant_id: item.variant_id,
            product_name: item.productName,
            variant_info: item.variantLabel,
            quantity: item.qty,
            unit_price: item.unitPrice,
            discount_percent: item.discountPercent,
            gst_percent: item.gstPercent,
            cgst_amount: item.cgst,
            sgst_amount: item.sgst,
            line_total: item.lineTotal,
          })),
          notes: newSale.notes,
          idempotencyKey: newSale.id,
        });
      }
      return newSale;
    },
    getSalesHistory: (filter) => {
      const history = get().sales.history;
      if (!filter) return history;
      return history.filter((sale) => {
        if (
          filter.paymentMethod &&
          sale.paymentMethod !== filter.paymentMethod
        ) {
          return false;
        }
        if (filter.search) {
          const q = filter.search.toLowerCase();
          const matchInvoice = sale.invoiceNumber.toLowerCase().includes(q);
          const matchCust = (sale.customerName ?? "").toLowerCase().includes(q);
          const matchPhone = (sale.customerPhone ?? "").includes(q);
          if (!matchInvoice && !matchCust && !matchPhone) return false;
        }
        return true;
      });
    },
  },

  customers: {
    list: INITIAL_CUSTOMERS,
    udharTransactions: INITIAL_UDHAR_TRANSACTIONS,
    addCustomer: (input) => {
      const now = new Date().toISOString();
      const newCustomer: Customer = {
        ...input,
        id: `cust_${uuidv4().slice(0, 8)}`,
        shop_id: SHOP_ID,
        loyaltyPoints: 0,
        totalSpent: 0,
        created_at: now,
      };
      set((state) => ({
        customers: {
          ...state.customers,
          list: [newCustomer, ...state.customers.list],
        },
      }));
      get().dashboard.refreshDashboard();
      if (get().dataSource === "supabase") {
        void dbInsertCustomer(get().auth.currentShop.id, input);
      }
      return newCustomer;
    },
    recordUdharPayment: (customerId, amount, paymentMode, note, skipDbSync) => {
      if (amount <= 0) return;
      const now = new Date().toISOString();
      const userId = get().auth.currentUser?.id ?? INITIAL_USERS[0].id;
      const txn: UdharTransaction = {
        id: `udh_${uuidv4().slice(0, 8)}`,
        shop_id: SHOP_ID,
        customer_id: customerId,
        type: "payment",
        amount,
        paymentMode,
        note: note ?? `Udhar payment received via ${paymentMode}`,
        created_by: userId,
        created_at: now,
      };
      set((state) => ({
        customers: {
          ...state.customers,
          list: state.customers.list.map((c) =>
            c.id === customerId
              ? { ...c, udharBalance: Math.max(0, c.udharBalance - amount) }
              : c
          ),
          udharTransactions: [txn, ...state.customers.udharTransactions],
        },
      }));
      get().dashboard.refreshDashboard();
      if (!skipDbSync && get().dataSource === "supabase") {
        void dbRecordUdharPaymentAtomic(customerId, amount, note);
      }
    },
    getUdharBalance: (customerId) => {
      const cust = get().customers.list.find((c) => c.id === customerId);
      return cust?.udharBalance ?? 0;
    },
  },

  inventory: {
    lowStockItems: initialAlerts.lowStockItems,
    deadSizeItems: initialAlerts.deadSizeItems,
    updateStock: (productId, variantId, deltaQty, skipDbSync) => {
      const now = new Date().toISOString();
      set((state) => {
        const updatedList = state.products.list.map((product) => {
          if (product.id !== productId) return product;
          return {
            ...product,
            updated_at: now,
            variants: product.variants.map((variant) =>
              variant.id === variantId
                ? {
                    ...variant,
                    stockQty: Math.max(0, variant.stockQty + deltaQty),
                  }
                : variant
            ),
          };
        });
        const alerts = computeInventoryAlerts(updatedList);
        return {
          products: { ...state.products, list: updatedList },
          inventory: { ...state.inventory, ...alerts },
        };
      });
      get().dashboard.refreshDashboard();
      if (!skipDbSync && get().dataSource === "supabase") {
        void dbAdjustStockAtomic(variantId, deltaQty);
      }
    },
  },

  expenses: {
    list: INITIAL_EXPENSES,
    addExpense: (input, skipDbSync) => {
      const now = new Date().toISOString();
      const newExpense: Expense = {
        ...input,
        id: `exp_${uuidv4().slice(0, 8)}`,
        shop_id: SHOP_ID,
        created_at: now,
      };
      set((state) => ({
        expenses: {
          ...state.expenses,
          list: [newExpense, ...state.expenses.list],
        },
      }));
      get().dashboard.refreshDashboard();
      if (!skipDbSync && get().dataSource === "supabase") {
        void dbInsertExpense({
          shopId: get().auth.currentShop.id,
          category: input.category,
          description: input.description,
          amount: input.amount,
          paymentMode: input.paymentMode,
          userId: get().auth.currentUser?.id,
        });
      }
      return newExpense;
    },
    getDailyTotal: (date) => {
      const list = get().expenses.list;
      if (date) {
        return list
          .filter((e) => e.date === date)
          .reduce((sum, e) => sum + e.amount, 0);
      }
      return list
        .filter((e) => isSameBusinessDay(e.date))
        .reduce((sum, e) => sum + e.amount, 0);
    },
  },

  suppliers: {
    list: INITIAL_SUPPLIERS,
    purchases: INITIAL_PURCHASES,
    addSupplier: (input) => {
      const now = new Date().toISOString();
      const newSupplier: Supplier = {
        ...input,
        id: `sup_${uuidv4().slice(0, 8)}`,
        shop_id: SHOP_ID,
        created_at: now,
      };
      set((state) => ({
        suppliers: {
          ...state.suppliers,
          list: [newSupplier, ...state.suppliers.list],
        },
      }));
      return newSupplier;
    },
    addPurchase: (input) => {
      const now = new Date().toISOString();
      const purchaseId = `pur_${uuidv4().slice(0, 8)}`;
      const newPurchase: Purchase = {
        ...input,
        id: purchaseId,
        shop_id: SHOP_ID,
        created_at: now,
      };
      set((state) => ({
        suppliers: {
          ...state.suppliers,
          purchases: [newPurchase, ...state.suppliers.purchases],
          list: state.suppliers.list.map((s) =>
            s.id === input.supplier_id
              ? {
                  ...s,
                  outstandingPayable:
                    s.outstandingPayable +
                    Math.max(0, input.totalAmount - input.paidAmount),
                }
              : s
          ),
        },
      }));
      return newPurchase;
    },
  },

  tailoring: {
    jobs: INITIAL_TAILORING_JOBS,
    addJob: (input) => {
      const now = new Date().toISOString();
      const existingCount = get().tailoring.jobs.length;
      const newJob: TailoringJob = {
        ...input,
        id: `tail_${uuidv4().slice(0, 8)}`,
        shop_id: SHOP_ID,
        ticketNumber: `TLR-${1042 + existingCount}`,
        balanceDue: Math.max(0, input.charges - input.advancePaid),
        created_at: now,
      };
      set((state) => ({
        tailoring: {
          ...state.tailoring,
          jobs: [newJob, ...state.tailoring.jobs],
        },
      }));
      get().dashboard.refreshDashboard();
      return newJob;
    },
    updateJobStatus: (jobId, status) => {
      const now = new Date().toISOString();
      set((state) => ({
        tailoring: {
          ...state.tailoring,
          jobs: state.tailoring.jobs.map((job) =>
            job.id === jobId
              ? {
                  ...job,
                  status,
                  deliveredAt: status === "Delivered" ? now : job.deliveredAt,
                }
              : job
          ),
        },
      }));
      get().dashboard.refreshDashboard();
    },
  },

  automation: {
    rules: INITIAL_AUTOMATION_RULES,
    voiceLogs: INITIAL_VOICE_LOGS,
    toggleRule: (ruleId) => {
      set((state) => ({
        automation: {
          ...state.automation,
          rules: state.automation.rules.map((r) =>
            r.id === ruleId ? { ...r, isEnabled: !r.isEnabled } : r
          ),
        },
      }));
    },
    addVoiceLog: (input) => {
      const now = new Date().toISOString();
      const log: VoiceAuditLog = {
        ...input,
        id: `vlog_${uuidv4().slice(0, 8)}`,
        shop_id: SHOP_ID,
        created_at: now,
      };
      set((state) => ({
        automation: {
          ...state.automation,
          voiceLogs: [log, ...state.automation.voiceLogs],
        },
      }));
    },
  },

  dashboard: {
    kpis: initialKPIs,
    eodHistory: INITIAL_EOD_RECONCILIATIONS,
    refreshDashboard: () => {
      const state = get();
      const kpis = computeKPIs({
        shopId: SHOP_ID,
        todaySales: state.sales.todaySales,
        expenses: state.expenses.list,
        customers: state.customers.list,
        lowStockItems: state.inventory.lowStockItems,
        deadSizeItems: state.inventory.deadSizeItems,
        tailoringJobs: state.tailoring.jobs,
      });
      set((prev) => ({
        dashboard: {
          ...prev.dashboard,
          kpis,
        },
      }));
    },
    saveEODReconciliation: (input) => {
      const now = new Date().toISOString();
      const record: EODReconciliation = {
        ...input,
        id: `eod_${uuidv4().slice(0, 8)}`,
        shop_id: SHOP_ID,
        closedAt: now,
      };
      set((state) => ({
        dashboard: {
          ...state.dashboard,
          eodHistory: [record, ...state.dashboard.eodHistory],
        },
      }));
    },
  },

  voice: {
    isListening: false,
    transcript: "",
    lastIntent: null,
    confirmationPending: null,
    setListening: (isListening) =>
      set((state) => ({ voice: { ...state.voice, isListening } })),
    setTranscript: (transcript) =>
      set((state) => ({ voice: { ...state.voice, transcript } })),
    setLastIntent: (lastIntent) =>
      set((state) => ({ voice: { ...state.voice, lastIntent } })),
    setConfirmationPending: (confirmationPending) =>
      set((state) => ({ voice: { ...state.voice, confirmationPending } })),
    resetVoice: () =>
      set((state) => ({
        voice: {
          ...state.voice,
          isListening: false,
          transcript: "",
          lastIntent: null,
          confirmationPending: null,
        },
      })),
  },

  voiceDrawerOpen: false,
  voiceStatus: "idle",
  voiceLanguage: "en-IN",
  voiceAutoExecute: true,
  voiceHistory: [],
  setVoiceDrawerOpen: (voiceDrawerOpen) => set({ voiceDrawerOpen }),
  setVoiceStatus: (voiceStatus) => set({ voiceStatus }),
  setVoiceLanguage: (voiceLanguage) => set({ voiceLanguage }),
  setVoiceAutoExecute: (voiceAutoExecute) => set({ voiceAutoExecute }),
  addVoiceInteraction: (item) =>
    set((state) => ({
      voiceHistory: [
        { ...item, timestamp: item.timestamp ?? new Date().toISOString() },
        ...state.voiceHistory,
      ].slice(0, 20),
    })),
  updateLatestVoiceInteractionStatus: (id, status, responseText, dataCards) =>
    set((state) => ({
      voiceHistory: state.voiceHistory.map((h) =>
        h.id === id
          ? {
              ...h,
              status,
              ...(responseText !== undefined ? { responseText } : {}),
              ...(dataCards !== undefined ? { dataCards } : {}),
            }
          : h
      ),
    })),

  dataSource: "local-demo",
  supabaseHydrated: false,
  hydrateFromSupabase: (data) => {
    const today = new Date().toISOString().split("T")[0];
    const alerts = computeInventoryAlerts(data.products);
    const todaySales = data.sales.filter((s) => s.created_at.startsWith(today));
    const kpis = computeKPIs({
      shopId: data.shop.id,
      todaySales,
      expenses: data.expenses,
      customers: data.customers,
      lowStockItems: alerts.lowStockItems,
      deadSizeItems: alerts.deadSizeItems,
      tailoringJobs: data.tailoringJobs,
    });
    set((state) => ({
      dataSource: "supabase",
      supabaseHydrated: true,
      auth: {
        ...state.auth,
        currentUser: data.user,
        currentShop: data.shop,
        users: data.users,
        isAuthenticated: true,
      },
      products: { ...state.products, list: data.products },
      sales: { ...state.sales, todaySales, history: data.sales },
      customers: {
        ...state.customers,
        list: data.customers,
        udharTransactions: data.udharTransactions,
      },
      inventory: {
        ...state.inventory,
        lowStockItems: alerts.lowStockItems,
        deadSizeItems: alerts.deadSizeItems,
      },
      expenses: { ...state.expenses, list: data.expenses },
      suppliers: {
        ...state.suppliers,
        list: data.suppliers,
        purchases: data.purchases,
      },
      tailoring: { ...state.tailoring, jobs: data.tailoringJobs },
      automation: {
        ...state.automation,
        rules: data.automationRules,
        voiceLogs: data.voiceLogs,
      },
      dashboard: { ...state.dashboard, kpis },
    }));
  },
}));
