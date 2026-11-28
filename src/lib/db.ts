import Database from 'better-sqlite3';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import {
  DEFAULT_OWNER_ID,
  DEFAULT_SHOP_ID,
  SEED_AUTOMATION_RULES,
  SEED_CUSTOMERS,
  SEED_EXPENSES,
  SEED_PRODUCTS,
  SEED_PURCHASE_ITEMS,
  SEED_PURCHASES,
  SEED_SALE_ITEMS,
  SEED_SALES,
  SEED_SHOP,
  SEED_SUPPLIERS,
  SEED_TAILORING_JOBS,
  SEED_UDHAR_TRANSACTIONS,
  SEED_USERS,
  SEED_VARIANTS,
  SEED_VOICE_AUDIT_LOGS,
  dateOnlyOffset,
  isoDaysOffset,
} from './seed-data';

export type DatabaseProvider = 'sqlite' | 'supabase';

export interface DatabaseClient {
  provider: DatabaseProvider;
  raw: Database.Database;
  transaction<T>(fn: () => T): T;
}

const DB_PATH = path.join(process.cwd(), 'nyee.db');

declare global {
  var __nyeeSqliteDb: Database.Database | undefined;
  var __nyeeDbInitialized: boolean | undefined;
}

export const SQLITE_SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS shops (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    address TEXT,
    city TEXT,
    state TEXT DEFAULT 'Andhra Pradesh',
    gstin TEXT,
    is_gst_registered INTEGER DEFAULT 0,
    phone TEXT,
    email TEXT,
    upi_id TEXT,
    invoice_prefix TEXT DEFAULT 'INV',
    logo_url TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    shop_id TEXT REFERENCES shops(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    role TEXT CHECK (role IN ('Owner','Manager','Cashier')) DEFAULT 'Cashier',
    avatar_url TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    shop_id TEXT REFERENCES shops(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT,
    subcategory TEXT,
    brand TEXT,
    description TEXT,
    hsn_code TEXT,
    gst_percent REAL DEFAULT 5,
    fabric_weave TEXT,
    border_type TEXT,
    blouse_piece_included INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS product_variants (
    id TEXT PRIMARY KEY,
    product_id TEXT REFERENCES products(id) ON DELETE CASCADE,
    shop_id TEXT REFERENCES shops(id) ON DELETE CASCADE,
    size TEXT,
    color TEXT,
    sku TEXT UNIQUE,
    barcode TEXT,
    cost_price REAL NOT NULL,
    selling_price REAL NOT NULL,
    mrp REAL,
    stock_qty INTEGER DEFAULT 0,
    reorder_threshold INTEGER DEFAULT 5,
    last_sold_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    shop_id TEXT REFERENCES shops(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    address TEXT,
    loyalty_points INTEGER DEFAULT 0,
    total_purchases REAL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS sales (
    id TEXT PRIMARY KEY,
    shop_id TEXT REFERENCES shops(id) ON DELETE CASCADE,
    customer_id TEXT REFERENCES customers(id),
    invoice_number TEXT NOT NULL,
    subtotal REAL NOT NULL,
    discount_amount REAL DEFAULT 0,
    cgst_amount REAL DEFAULT 0,
    sgst_amount REAL DEFAULT 0,
    total_amount REAL NOT NULL,
    payment_mode TEXT CHECK (payment_mode IN ('Cash','UPI','Card','Udhar','Split')),
    cash_amount REAL DEFAULT 0,
    upi_amount REAL DEFAULT 0,
    card_amount REAL DEFAULT 0,
    udhar_amount REAL DEFAULT 0,
    is_return INTEGER DEFAULT 0,
    original_sale_id TEXT REFERENCES sales(id),
    notes TEXT,
    created_by TEXT REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS sale_items (
    id TEXT PRIMARY KEY,
    sale_id TEXT REFERENCES sales(id) ON DELETE CASCADE,
    variant_id TEXT REFERENCES product_variants(id),
    product_name TEXT NOT NULL,
    variant_info TEXT,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    discount_percent REAL DEFAULT 0,
    gst_percent REAL DEFAULT 0,
    cgst_amount REAL DEFAULT 0,
    sgst_amount REAL DEFAULT 0,
    line_total REAL NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS udhar_transactions (
    id TEXT PRIMARY KEY,
    shop_id TEXT REFERENCES shops(id) ON DELETE CASCADE,
    customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
    sale_id TEXT REFERENCES sales(id),
    type TEXT CHECK (type IN ('credit','payment')),
    amount REAL NOT NULL,
    balance_after REAL NOT NULL,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS suppliers (
    id TEXT PRIMARY KEY,
    shop_id TEXT REFERENCES shops(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    company TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    city TEXT,
    gstin TEXT,
    categories TEXT DEFAULT '[]',
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS purchases (
    id TEXT PRIMARY KEY,
    shop_id TEXT REFERENCES shops(id) ON DELETE CASCADE,
    supplier_id TEXT REFERENCES suppliers(id),
    po_number TEXT,
    total_amount REAL,
    status TEXT CHECK (status IN ('draft','ordered','received','partial')) DEFAULT 'draft',
    notes TEXT,
    received_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS purchase_items (
    id TEXT PRIMARY KEY,
    purchase_id TEXT REFERENCES purchases(id) ON DELETE CASCADE,
    variant_id TEXT REFERENCES product_variants(id),
    quantity INTEGER NOT NULL,
    cost_price REAL NOT NULL,
    received_qty INTEGER DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS tailoring_jobs (
    id TEXT PRIMARY KEY,
    shop_id TEXT REFERENCES shops(id) ON DELETE CASCADE,
    sale_id TEXT REFERENCES sales(id),
    customer_id TEXT REFERENCES customers(id),
    job_type TEXT CHECK (job_type IN ('hemming','fitting','fall-pico','maggam','other')),
    description TEXT,
    tailor_name TEXT,
    charges REAL DEFAULT 0,
    due_date TEXT,
    status TEXT CHECK (status IN ('Pending','Ready','Delivered')) DEFAULT 'Pending',
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    shop_id TEXT REFERENCES shops(id) ON DELETE CASCADE,
    category TEXT CHECK (category IN ('chai_snacks','electricity','staff_advance','transport','tailoring','rent','maintenance','other')),
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    payment_mode TEXT DEFAULT 'Cash',
    created_by TEXT REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS automation_rules (
    id TEXT PRIMARY KEY,
    shop_id TEXT REFERENCES shops(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type TEXT CHECK (type IN ('low_stock_alert','eod_summary','udhar_reminder','dead_size_clearance')),
    is_enabled INTEGER DEFAULT 1,
    config TEXT DEFAULT '{}',
    last_run_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS voice_audit_logs (
    id TEXT PRIMARY KEY,
    shop_id TEXT REFERENCES shops(id) ON DELETE CASCADE,
    user_id TEXT REFERENCES users(id),
    transcript TEXT,
    intent TEXT,
    action_type TEXT,
    action_data TEXT,
    was_confirmed INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS subscriptions (
    id TEXT PRIMARY KEY,
    shop_id TEXT REFERENCES shops(id) ON DELETE CASCADE,
    plan TEXT CHECK (plan IN ('free','starter','pro','enterprise')) DEFAULT 'free',
    status TEXT DEFAULT 'active',
    starts_at TEXT DEFAULT (datetime('now')),
    ends_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
];

const SQLITE_INDEX_STATEMENTS: string[] = [
  'CREATE INDEX IF NOT EXISTS idx_users_shop_id ON users(shop_id)',
  'CREATE INDEX IF NOT EXISTS idx_products_shop_category ON products(shop_id, category)',
  'CREATE INDEX IF NOT EXISTS idx_variants_product_id ON product_variants(product_id)',
  'CREATE INDEX IF NOT EXISTS idx_variants_shop_id ON product_variants(shop_id)',
  'CREATE INDEX IF NOT EXISTS idx_variants_barcode ON product_variants(barcode)',
  'CREATE INDEX IF NOT EXISTS idx_customers_shop_id ON customers(shop_id)',
  'CREATE INDEX IF NOT EXISTS idx_sales_shop_created ON sales(shop_id, created_at)',
  'CREATE INDEX IF NOT EXISTS idx_sales_customer_id ON sales(customer_id)',
  'CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id)',
  'CREATE INDEX IF NOT EXISTS idx_udhar_customer_created ON udhar_transactions(customer_id, created_at)',
  'CREATE INDEX IF NOT EXISTS idx_suppliers_shop_id ON suppliers(shop_id)',
  'CREATE INDEX IF NOT EXISTS idx_purchases_shop_id ON purchases(shop_id)',
  'CREATE INDEX IF NOT EXISTS idx_tailoring_shop_status ON tailoring_jobs(shop_id, status)',
  'CREATE INDEX IF NOT EXISTS idx_expenses_shop_created ON expenses(shop_id, created_at)',
];

function openSqliteConnection(): Database.Database {
  if (!globalThis.__nyeeSqliteDb) {
    const db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    globalThis.__nyeeSqliteDb = db;
  }
  return globalThis.__nyeeSqliteDb;
}

function createTables(db: Database.Database): void {
  for (const stmt of SQLITE_SCHEMA_STATEMENTS) {
    db.exec(stmt);
  }
  for (const idx of SQLITE_INDEX_STATEMENTS) {
    db.exec(idx);
  }
}

function seedDatabase(db: Database.Database): boolean {
  const existing = db.prepare('SELECT COUNT(*) as count FROM shops').get() as { count: number };
  if (existing.count > 0) {
    return false;
  }

  const runSeed = db.transaction(() => {
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO shops (id, name, address, city, state, gstin, is_gst_registered, phone, email, upi_id, invoice_prefix, logo_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      SEED_SHOP.id,
      SEED_SHOP.name,
      SEED_SHOP.address,
      SEED_SHOP.city,
      SEED_SHOP.state,
      SEED_SHOP.gstin,
      SEED_SHOP.is_gst_registered ? 1 : 0,
      SEED_SHOP.phone,
      SEED_SHOP.email,
      SEED_SHOP.upi_id,
      SEED_SHOP.invoice_prefix,
      SEED_SHOP.logo_url,
      now
    );

    const insertUser = db.prepare(
      `INSERT INTO users (id, shop_id, name, email, phone, role, avatar_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const user of SEED_USERS) {
      insertUser.run(user.id, user.shop_id, user.name, user.email, user.phone, user.role, user.avatar_url, now);
    }

    db.prepare(
      `INSERT INTO subscriptions (id, shop_id, plan, status, starts_at, ends_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      '99999999-9999-4999-8999-999999999901',
      DEFAULT_SHOP_ID,
      'pro',
      'active',
      isoDaysOffset(-30, 9),
      isoDaysOffset(335, 9),
      now
    );

    const insertProduct = db.prepare(
      `INSERT INTO products (id, shop_id, name, category, subcategory, brand, description, hsn_code, gst_percent, fabric_weave, border_type, blouse_piece_included, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const p of SEED_PRODUCTS) {
      insertProduct.run(
        p.id,
        p.shop_id,
        p.name,
        p.category,
        p.subcategory,
        p.brand,
        p.description,
        p.hsn_code,
        p.gst_percent,
        p.fabric_weave,
        p.border_type,
        p.blouse_piece_included ? 1 : 0,
        p.is_active ? 1 : 0,
        now
      );
    }

    const insertVariant = db.prepare(
      `INSERT INTO product_variants (id, product_id, shop_id, size, color, sku, barcode, cost_price, selling_price, mrp, stock_qty, reorder_threshold, last_sold_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const v of SEED_VARIANTS) {
      insertVariant.run(
        v.id,
        v.product_id,
        v.shop_id,
        v.size,
        v.color,
        v.sku,
        v.barcode,
        v.cost_price,
        v.selling_price,
        v.mrp,
        v.stock_qty,
        v.reorder_threshold,
        v.last_sold_days_ago !== null ? isoDaysOffset(-v.last_sold_days_ago, 15) : null,
        now
      );
    }

    const insertCustomer = db.prepare(
      `INSERT INTO customers (id, shop_id, name, phone, email, address, loyalty_points, total_purchases, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const c of SEED_CUSTOMERS) {
      insertCustomer.run(c.id, c.shop_id, c.name, c.phone, c.email, c.address, c.loyalty_points, c.total_purchases, now);
    }

    const insertSupplier = db.prepare(
      `INSERT INTO suppliers (id, shop_id, name, company, phone, email, address, city, gstin, categories, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const s of SEED_SUPPLIERS) {
      insertSupplier.run(
        s.id,
        s.shop_id,
        s.name,
        s.company,
        s.phone,
        s.email,
        s.address,
        s.city,
        s.gstin,
        JSON.stringify(s.categories),
        now
      );
    }

    const insertSale = db.prepare(
      `INSERT INTO sales (id, shop_id, customer_id, invoice_number, subtotal, discount_amount, cgst_amount, sgst_amount, total_amount, payment_mode, cash_amount, upi_amount, card_amount, udhar_amount, is_return, original_sale_id, notes, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const sale of SEED_SALES) {
      insertSale.run(
        sale.id,
        sale.shop_id,
        sale.customer_id,
        sale.invoice_number,
        sale.subtotal,
        sale.discount_amount,
        sale.cgst_amount,
        sale.sgst_amount,
        sale.total_amount,
        sale.payment_mode,
        sale.cash_amount,
        sale.upi_amount,
        sale.card_amount,
        sale.udhar_amount,
        sale.is_return ? 1 : 0,
        sale.original_sale_id,
        sale.notes,
        sale.created_by,
        isoDaysOffset(-sale.days_ago, sale.hour)
      );
    }

    const insertSaleItem = db.prepare(
      `INSERT INTO sale_items (id, sale_id, variant_id, product_name, variant_info, quantity, unit_price, discount_percent, gst_percent, cgst_amount, sgst_amount, line_total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const item of SEED_SALE_ITEMS) {
      insertSaleItem.run(
        item.id,
        item.sale_id,
        item.variant_id,
        item.product_name,
        item.variant_info,
        item.quantity,
        item.unit_price,
        item.discount_percent,
        item.gst_percent,
        item.cgst_amount,
        item.sgst_amount,
        item.line_total
      );
    }

    const insertUdhar = db.prepare(
      `INSERT INTO udhar_transactions (id, shop_id, customer_id, sale_id, type, amount, balance_after, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const u of SEED_UDHAR_TRANSACTIONS) {
      insertUdhar.run(
        u.id,
        u.shop_id,
        u.customer_id,
        u.sale_id,
        u.type,
        u.amount,
        u.balance_after,
        u.notes,
        isoDaysOffset(-u.days_ago, 13)
      );
    }

    const insertPurchase = db.prepare(
      `INSERT INTO purchases (id, shop_id, supplier_id, po_number, total_amount, status, notes, received_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const p of SEED_PURCHASES) {
      insertPurchase.run(
        p.id,
        p.shop_id,
        p.supplier_id,
        p.po_number,
        p.total_amount,
        p.status,
        p.notes,
        p.received_days_ago !== null ? isoDaysOffset(-p.received_days_ago, 11) : null,
        isoDaysOffset(-12, 10)
      );
    }

    const insertPurchaseItem = db.prepare(
      `INSERT INTO purchase_items (id, purchase_id, variant_id, quantity, cost_price, received_qty)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const pi of SEED_PURCHASE_ITEMS) {
      insertPurchaseItem.run(pi.id, pi.purchase_id, pi.variant_id, pi.quantity, pi.cost_price, pi.received_qty);
    }

    const insertTailoring = db.prepare(
      `INSERT INTO tailoring_jobs (id, shop_id, sale_id, customer_id, job_type, description, tailor_name, charges, due_date, status, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const t of SEED_TAILORING_JOBS) {
      insertTailoring.run(
        t.id,
        t.shop_id,
        t.sale_id,
        t.customer_id,
        t.job_type,
        t.description,
        t.tailor_name,
        t.charges,
        dateOnlyOffset(t.due_days_offset),
        t.status,
        t.notes,
        now
      );
    }

    const insertExpense = db.prepare(
      `INSERT INTO expenses (id, shop_id, category, description, amount, payment_mode, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const e of SEED_EXPENSES) {
      insertExpense.run(
        e.id,
        e.shop_id,
        e.category,
        e.description,
        e.amount,
        e.payment_mode,
        e.created_by,
        isoDaysOffset(-e.days_ago, 16)
      );
    }

    const insertRule = db.prepare(
      `INSERT INTO automation_rules (id, shop_id, name, type, is_enabled, config, last_run_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const r of SEED_AUTOMATION_RULES) {
      insertRule.run(
        r.id,
        r.shop_id,
        r.name,
        r.type,
        r.is_enabled ? 1 : 0,
        JSON.stringify(r.config),
        r.last_run_days_ago !== null ? isoDaysOffset(-r.last_run_days_ago, 21) : null,
        now
      );
    }

    const insertVoiceLog = db.prepare(
      `INSERT INTO voice_audit_logs (id, shop_id, user_id, transcript, intent, action_type, action_data, was_confirmed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const v of SEED_VOICE_AUDIT_LOGS) {
      insertVoiceLog.run(
        v.id,
        v.shop_id,
        v.user_id,
        v.transcript,
        v.intent,
        v.action_type,
        JSON.stringify(v.action_data),
        v.was_confirmed ? 1 : 0,
        isoDaysOffset(-v.days_ago, 11)
      );
    }
  });

  runSeed();
  return true;
}

export interface InitDBResult {
  initialized: boolean;
  seeded: boolean;
  provider: DatabaseProvider;
  dbPath: string;
}

export function initDB(): InitDBResult {
  const db = openSqliteConnection();
  createTables(db);
  const seeded = seedDatabase(db);
  globalThis.__nyeeDbInitialized = true;
  return {
    initialized: true,
    seeded,
    provider: 'sqlite',
    dbPath: DB_PATH,
  };
}

export function getDB(): Database.Database {
  if (!globalThis.__nyeeDbInitialized) {
    initDB();
  }
  return openSqliteConnection();
}

export function getDatabaseClient(): DatabaseClient {
  const db = getDB();
  return {
    provider: 'sqlite',
    raw: db,
    transaction<T>(fn: () => T): T {
      return db.transaction(fn)();
    },
  };
}

export function generateId(): string {
  return uuidv4();
}

export function getDefaultShopId(): string {
  return DEFAULT_SHOP_ID;
}

export function getDefaultUserId(): string {
  return DEFAULT_OWNER_ID;
}

export function getLocalDayBoundsISO(date: Date = new Date()): { start: string; end: string; dateKey: string } {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
  const year = start.getFullYear();
  const month = String(start.getMonth() + 1).padStart(2, '0');
  const day = String(start.getDate()).padStart(2, '0');
  return {
    start: start.toISOString(),
    end: end.toISOString(),
    dateKey: `${year}-${month}-${day}`,
  };
}
