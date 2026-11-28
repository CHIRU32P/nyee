# NYEE — AI-Powered Retail Shop Management SaaS (by ZYRO Solutions)

NYEE is a multi-tenant SaaS retail shop management system built for independent Indian apparel, saree/textile, kidswear, footwear, and accessories shops, featuring an Apple-inspired **White-Maximum Liquid Glass** UI, **Framer Motion spring-physics** on every interaction, and an integrated **AI Voice Assistant** with strict confirmation gates.

## Key Modules

1. **Executive Glass Dashboard** (`/dashboard`): Live KPIs (Today's Sales, Estimated Profit, Bills Count, Low-Stock Alerts, Pending Udhar), 7-day sales trend chart, top categories, and quick-action pills.
2. **Variant Matrix Inventory** (`/inventory`): Apparel, Saree (Fabric/Weave/Border/Blouse Piece), & Footwear variant matrix, Dead-Size (>60 days unsold) alerts, inline restock, and printable Barcode/Price Tag preview.
3. **Fast POS & Billing** (`/billing`): Instant search by name, SKU, color, or barcode; CGST/SGST auto-calculation; Cash/UPI/Card/Udhar payment modes; dynamic **UPI QR code**; printable invoice; and one-click **WhatsApp Bill Share**.
4. **Customers & Udhar Ledger** (`/customers`): Customer directory, purchase history, Udhar credit ledger, payment collection, and pre-filled WhatsApp payment reminder with UPI link.
5. **Suppliers & Reorder Lists** (`/suppliers`): Supplier directory, Purchase Orders, and one-click Low-Stock Reorder List grouped by supplier.
6. **Tailoring & Fall-Pico Tracker** (`/tailoring`): Post-sale alteration tracking (Fall/Pico, Hemming, Fitting, Maggam) with Due Today alerts and `Pending → Ready → Delivered` status cycling.
7. **Expenses & Daily Shop Closing** (`/expenses`): Quick petty cash expense logging and End-of-Day (EOD) Cash Drawer Reconciliation.
8. **Automation Engine** (`/automation`): Toggleable smart rules and live Voice/Automation audit log.
9. **Settings & RBAC** (`/settings`): Shop profile (GSTIN, UPI ID), role switching (`Owner`, `Manager`, `Cashier`), and Voice language selection (`en-IN` / `te-IN`).
10. **NYEE AI Voice Assistant** (`⌘K` / Floating Orb): Supports browser Web Speech API (`en-IN` and `te-IN`) + text command fallback, immediate read queries, and mandatory **Confirmation Cards** before any database write.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. It launches directly into the Executive Dashboard pre-seeded with *Sri Lakshmi Textiles & Readymades, Jagadamba Junction, Visakhapatnam*.

## Environment Variables (Optional)

Copy `.env.example` to `.env.local` to connect **Supabase** (`supabase/schema.sql`), **Sarvam AI** (`Saaras` STT + `Bulbul` TTS), or **OpenAI/Gemini** NLU. Without any keys, the app runs out-of-the-box locally using the in-memory/SQLite data layer and browser Web Speech API + text command fallback.
