-- ============================================================================
-- NYEE Retail & Textile SaaS - Complete PostgreSQL / Supabase Schema
-- ============================================================================
-- Includes:
--   1. Core & Tenant Tables (16 tables)
--   2. Indexes for common query patterns
--   3. Row Level Security (RLS) policies for strict shop_id isolation
--   4. Realistic Visakhapatnam seed data (Sri Lakshmi Textiles & Readymades)
-- ============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- shops
CREATE TABLE shops (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  address TEXT,
  city TEXT,
  state TEXT DEFAULT 'Andhra Pradesh',
  gstin TEXT,
  is_gst_registered BOOLEAN DEFAULT false,
  phone TEXT,
  email TEXT,
  upi_id TEXT,
  invoice_prefix TEXT DEFAULT 'INV',
  logo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- users (with roles)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  role TEXT CHECK (role IN ('Owner','Manager','Cashier')) DEFAULT 'Cashier',
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- products
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT, -- Shirts, Sarees, Kurtis, Footwear, Kids Wear, Accessories
  subcategory TEXT,
  brand TEXT,
  description TEXT,
  hsn_code TEXT,
  gst_percent NUMERIC(5,2) DEFAULT 5,
  -- Saree-specific
  fabric_weave TEXT, -- Uppada Pattu, Kanchipuram, Cotton, Georgette, etc.
  border_type TEXT,
  blouse_piece_included BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- product_variants
CREATE TABLE product_variants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  size TEXT, -- S, M, L, XL, XXL, Free Size, UK 6-11
  color TEXT,
  sku TEXT UNIQUE,
  barcode TEXT,
  cost_price NUMERIC(10,2) NOT NULL,
  selling_price NUMERIC(10,2) NOT NULL,
  mrp NUMERIC(10,2),
  stock_qty INTEGER DEFAULT 0,
  reorder_threshold INTEGER DEFAULT 5,
  last_sold_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- customers
CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  address TEXT,
  loyalty_points INTEGER DEFAULT 0,
  total_purchases NUMERIC(12,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- sales
CREATE TABLE sales (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id),
  invoice_number TEXT NOT NULL,
  subtotal NUMERIC(12,2) NOT NULL,
  discount_amount NUMERIC(10,2) DEFAULT 0,
  cgst_amount NUMERIC(10,2) DEFAULT 0,
  sgst_amount NUMERIC(10,2) DEFAULT 0,
  total_amount NUMERIC(12,2) NOT NULL,
  payment_mode TEXT CHECK (payment_mode IN ('Cash','UPI','Card','Udhar','Split')),
  cash_amount NUMERIC(10,2) DEFAULT 0,
  upi_amount NUMERIC(10,2) DEFAULT 0,
  card_amount NUMERIC(10,2) DEFAULT 0,
  udhar_amount NUMERIC(10,2) DEFAULT 0,
  is_return BOOLEAN DEFAULT false,
  original_sale_id UUID REFERENCES sales(id),
  notes TEXT,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- sale_items
CREATE TABLE sale_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sale_id UUID REFERENCES sales(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES product_variants(id),
  product_name TEXT NOT NULL,
  variant_info TEXT,
  quantity INTEGER NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL,
  discount_percent NUMERIC(5,2) DEFAULT 0,
  gst_percent NUMERIC(5,2) DEFAULT 0,
  cgst_amount NUMERIC(10,2) DEFAULT 0,
  sgst_amount NUMERIC(10,2) DEFAULT 0,
  line_total NUMERIC(10,2) NOT NULL
);

-- udhar_transactions
CREATE TABLE udhar_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  sale_id UUID REFERENCES sales(id),
  type TEXT CHECK (type IN ('credit','payment')),
  amount NUMERIC(10,2) NOT NULL,
  balance_after NUMERIC(10,2) NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- suppliers
CREATE TABLE suppliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  company TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  city TEXT,
  gstin TEXT,
  categories TEXT[], -- what they supply
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- purchases
CREATE TABLE purchases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  supplier_id UUID REFERENCES suppliers(id),
  po_number TEXT,
  total_amount NUMERIC(12,2),
  status TEXT CHECK (status IN ('draft','ordered','received','partial')) DEFAULT 'draft',
  notes TEXT,
  received_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- purchase_items
CREATE TABLE purchase_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  purchase_id UUID REFERENCES purchases(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES product_variants(id),
  quantity INTEGER NOT NULL,
  cost_price NUMERIC(10,2) NOT NULL,
  received_qty INTEGER DEFAULT 0
);

-- tailoring_jobs
CREATE TABLE tailoring_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  sale_id UUID REFERENCES sales(id),
  customer_id UUID REFERENCES customers(id),
  job_type TEXT CHECK (job_type IN ('hemming','fitting','fall-pico','maggam','other')),
  description TEXT,
  tailor_name TEXT,
  charges NUMERIC(10,2) DEFAULT 0,
  due_date DATE,
  status TEXT CHECK (status IN ('Pending','Ready','Delivered')) DEFAULT 'Pending',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- expenses
CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  category TEXT CHECK (category IN ('chai_snacks','electricity','staff_advance','transport','tailoring','rent','maintenance','other')),
  description TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  payment_mode TEXT DEFAULT 'Cash',
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- automation_rules
CREATE TABLE automation_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT CHECK (type IN ('low_stock_alert','eod_summary','udhar_reminder','dead_size_clearance')),
  is_enabled BOOLEAN DEFAULT true,
  config JSONB DEFAULT '{}',
  last_run_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- voice_audit_logs
CREATE TABLE voice_audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  transcript TEXT,
  intent TEXT,
  action_type TEXT,
  action_data JSONB,
  was_confirmed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- subscriptions
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  plan TEXT CHECK (plan IN ('free','starter','pro','enterprise')) DEFAULT 'free',
  status TEXT DEFAULT 'active',
  starts_at TIMESTAMPTZ DEFAULT NOW(),
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 2. INDEXES FOR COMMON QUERIES
-- ============================================================================

-- users
CREATE INDEX idx_users_shop_id ON users(shop_id);
CREATE INDEX idx_users_email ON users(email);

-- products
CREATE INDEX idx_products_shop_id ON products(shop_id);
CREATE INDEX idx_products_shop_category ON products(shop_id, category);
CREATE INDEX idx_products_shop_active ON products(shop_id, is_active);
CREATE INDEX idx_products_name ON products(name);

-- product_variants
CREATE INDEX idx_variants_product_id ON product_variants(product_id);
CREATE INDEX idx_variants_shop_id ON product_variants(shop_id);
CREATE INDEX idx_variants_sku ON product_variants(sku);
CREATE INDEX idx_variants_barcode ON product_variants(barcode);
CREATE INDEX idx_variants_low_stock ON product_variants(shop_id, stock_qty, reorder_threshold);

-- customers
CREATE INDEX idx_customers_shop_id ON customers(shop_id);
CREATE INDEX idx_customers_shop_phone ON customers(shop_id, phone);
CREATE INDEX idx_customers_shop_name ON customers(shop_id, name);

-- sales
CREATE INDEX idx_sales_shop_id ON sales(shop_id);
CREATE INDEX idx_sales_shop_created_at ON sales(shop_id, created_at DESC);
CREATE INDEX idx_sales_customer_id ON sales(customer_id);
CREATE INDEX idx_sales_invoice_number ON sales(shop_id, invoice_number);
CREATE INDEX idx_sales_payment_mode ON sales(shop_id, payment_mode);

-- sale_items
CREATE INDEX idx_sale_items_sale_id ON sale_items(sale_id);
CREATE INDEX idx_sale_items_variant_id ON sale_items(variant_id);

-- udhar_transactions
CREATE INDEX idx_udhar_shop_id ON udhar_transactions(shop_id);
CREATE INDEX idx_udhar_customer_created ON udhar_transactions(customer_id, created_at DESC);
CREATE INDEX idx_udhar_sale_id ON udhar_transactions(sale_id);

-- suppliers
CREATE INDEX idx_suppliers_shop_id ON suppliers(shop_id);
CREATE INDEX idx_suppliers_city ON suppliers(shop_id, city);

-- purchases
CREATE INDEX idx_purchases_shop_id ON purchases(shop_id);
CREATE INDEX idx_purchases_supplier_id ON purchases(supplier_id);
CREATE INDEX idx_purchases_status ON purchases(shop_id, status);

-- purchase_items
CREATE INDEX idx_purchase_items_purchase_id ON purchase_items(purchase_id);
CREATE INDEX idx_purchase_items_variant_id ON purchase_items(variant_id);

-- tailoring_jobs
CREATE INDEX idx_tailoring_shop_id ON tailoring_jobs(shop_id);
CREATE INDEX idx_tailoring_status_due ON tailoring_jobs(shop_id, status, due_date);
CREATE INDEX idx_tailoring_customer_id ON tailoring_jobs(customer_id);
CREATE INDEX idx_tailoring_sale_id ON tailoring_jobs(sale_id);

-- expenses
CREATE INDEX idx_expenses_shop_id ON expenses(shop_id);
CREATE INDEX idx_expenses_shop_created ON expenses(shop_id, created_at DESC);
CREATE INDEX idx_expenses_category ON expenses(shop_id, category);

-- automation_rules
CREATE INDEX idx_automation_rules_shop_id ON automation_rules(shop_id);

-- voice_audit_logs
CREATE INDEX idx_voice_logs_shop_created ON voice_audit_logs(shop_id, created_at DESC);
CREATE INDEX idx_voice_logs_user_id ON voice_audit_logs(user_id);

-- subscriptions
CREATE INDEX idx_subscriptions_shop_status ON subscriptions(shop_id, status);

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS) POLICIES FOR SHOP_ID ISOLATION
-- ============================================================================

-- Helper function returning the authenticated user's shop_id
CREATE OR REPLACE FUNCTION public.current_user_shop_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT shop_id FROM public.users WHERE id = auth.uid() LIMIT 1;
$$;

-- Enable RLS on ALL tenant tables
ALTER TABLE shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE udhar_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE tailoring_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- shops policies (tenant root isolated by shop id)
CREATE POLICY "shops_select_own" ON shops
  FOR SELECT TO authenticated
  USING (id = public.current_user_shop_id());

CREATE POLICY "shops_update_own" ON shops
  FOR UPDATE TO authenticated
  USING (id = public.current_user_shop_id())
  WITH CHECK (id = public.current_user_shop_id());

-- users policies
CREATE POLICY "users_select_same_shop" ON users
  FOR SELECT TO authenticated
  USING (shop_id = public.current_user_shop_id() OR id = auth.uid());

CREATE POLICY "users_insert_same_shop" ON users
  FOR INSERT TO authenticated
  WITH CHECK (shop_id = public.current_user_shop_id());

CREATE POLICY "users_update_same_shop" ON users
  FOR UPDATE TO authenticated
  USING (shop_id = public.current_user_shop_id())
  WITH CHECK (shop_id = public.current_user_shop_id());

CREATE POLICY "users_delete_same_shop" ON users
  FOR DELETE TO authenticated
  USING (shop_id = public.current_user_shop_id());

-- products policies
CREATE POLICY "products_shop_isolation" ON products
  FOR ALL TO authenticated
  USING (shop_id = public.current_user_shop_id())
  WITH CHECK (shop_id = public.current_user_shop_id());

-- product_variants policies
CREATE POLICY "product_variants_shop_isolation" ON product_variants
  FOR ALL TO authenticated
  USING (shop_id = public.current_user_shop_id())
  WITH CHECK (shop_id = public.current_user_shop_id());

-- customers policies
CREATE POLICY "customers_shop_isolation" ON customers
  FOR ALL TO authenticated
  USING (shop_id = public.current_user_shop_id())
  WITH CHECK (shop_id = public.current_user_shop_id());

-- sales policies
CREATE POLICY "sales_shop_isolation" ON sales
  FOR ALL TO authenticated
  USING (shop_id = public.current_user_shop_id())
  WITH CHECK (shop_id = public.current_user_shop_id());

-- sale_items policies (isolated through parent sales.shop_id)
CREATE POLICY "sale_items_shop_isolation" ON sale_items
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sales s
      WHERE s.id = sale_items.sale_id
        AND s.shop_id = public.current_user_shop_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM sales s
      WHERE s.id = sale_items.sale_id
        AND s.shop_id = public.current_user_shop_id()
    )
  );

-- udhar_transactions policies
CREATE POLICY "udhar_transactions_shop_isolation" ON udhar_transactions
  FOR ALL TO authenticated
  USING (shop_id = public.current_user_shop_id())
  WITH CHECK (shop_id = public.current_user_shop_id());

-- suppliers policies
CREATE POLICY "suppliers_shop_isolation" ON suppliers
  FOR ALL TO authenticated
  USING (shop_id = public.current_user_shop_id())
  WITH CHECK (shop_id = public.current_user_shop_id());

-- purchases policies
CREATE POLICY "purchases_shop_isolation" ON purchases
  FOR ALL TO authenticated
  USING (shop_id = public.current_user_shop_id())
  WITH CHECK (shop_id = public.current_user_shop_id());

-- purchase_items policies (isolated through parent purchases.shop_id)
CREATE POLICY "purchase_items_shop_isolation" ON purchase_items
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM purchases p
      WHERE p.id = purchase_items.purchase_id
        AND p.shop_id = public.current_user_shop_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM purchases p
      WHERE p.id = purchase_items.purchase_id
        AND p.shop_id = public.current_user_shop_id()
    )
  );

-- tailoring_jobs policies
CREATE POLICY "tailoring_jobs_shop_isolation" ON tailoring_jobs
  FOR ALL TO authenticated
  USING (shop_id = public.current_user_shop_id())
  WITH CHECK (shop_id = public.current_user_shop_id());

-- expenses policies
CREATE POLICY "expenses_shop_isolation" ON expenses
  FOR ALL TO authenticated
  USING (shop_id = public.current_user_shop_id())
  WITH CHECK (shop_id = public.current_user_shop_id());

-- automation_rules policies
CREATE POLICY "automation_rules_shop_isolation" ON automation_rules
  FOR ALL TO authenticated
  USING (shop_id = public.current_user_shop_id())
  WITH CHECK (shop_id = public.current_user_shop_id());

-- voice_audit_logs policies
CREATE POLICY "voice_audit_logs_shop_isolation" ON voice_audit_logs
  FOR ALL TO authenticated
  USING (shop_id = public.current_user_shop_id())
  WITH CHECK (shop_id = public.current_user_shop_id());

-- subscriptions policies
CREATE POLICY "subscriptions_shop_isolation" ON subscriptions
  FOR ALL TO authenticated
  USING (shop_id = public.current_user_shop_id())
  WITH CHECK (shop_id = public.current_user_shop_id());

-- ============================================================================
-- 4. SEED DATA - SRI LAKSHMI TEXTILES & READYMADES (VISAKHAPATNAM, AP)
-- ============================================================================

INSERT INTO shops (id, name, address, city, state, gstin, is_gst_registered, phone, email, upi_id, invoice_prefix, logo_url)
VALUES (
  '11111111-1111-4111-8111-111111111101',
  'Sri Lakshmi Textiles & Readymades',
  'Door No. 28-14-12, Main Road, Jagadamba Junction',
  'Visakhapatnam',
  'Andhra Pradesh',
  '37AABCS1234F1Z5',
  true,
  '+91 891 2564789',
  'accounts@srilakshmitextiles.in',
  'srilakshmitextiles@okicici',
  'SLT',
  '/images/shop-logo.png'
);

INSERT INTO users (id, shop_id, name, email, phone, role)
VALUES
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'Suresh Kumar', 'suresh@srilakshmitextiles.in', '9848112233', 'Owner'),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', 'Padmavathi Devi', 'padma@srilakshmitextiles.in', '9848223344', 'Manager'),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101', 'Raju Naidu', 'raju@srilakshmitextiles.in', '9848334455', 'Cashier');

-- Subscriptions
INSERT INTO subscriptions (id, shop_id, plan, status, starts_at, ends_at)
VALUES (
  '99999999-9999-4999-8999-999999999901',
  '11111111-1111-4111-8111-111111111101',
  'pro',
  'active',
  NOW() - INTERVAL '30 days',
  NOW() + INTERVAL '335 days'
);

-- Products (16 products covering Shirts, Pants, Sarees, Kurtis, Kids Wear, Footwear, Accessories)
INSERT INTO products (id, shop_id, name, category, subcategory, brand, description, hsn_code, gst_percent, fabric_weave, border_type, blouse_piece_included, is_active)
VALUES
  ('33333333-3333-4333-8333-333333333301', '11111111-1111-4111-8111-111111111101', 'Uppada Pattu Bridal Saree', 'Sarees', 'Silk Sarees', 'Uppada Weavers Co-op', 'Handloom pure silk Uppada pattu saree with jamdani motifs', '5007', 5.00, 'Uppada Pattu', 'Gold Zari Temple Border', true, true),
  ('33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111101', 'Kanchipuram Pure Silk Saree', 'Sarees', 'Wedding Silk', 'Kanchi Looms', 'Traditional Kanchipuram mulberry silk saree with rich pallu', '5007', 5.00, 'Kanchipuram', 'Korvai Zari Border', true, true),
  ('33333333-3333-4333-8333-333333333303', '11111111-1111-4111-8111-111111111101', 'Mangalagiri Cotton Handloom Saree', 'Sarees', 'Daily Cotton', 'Mangalagiri Guild', 'Breathable coastal Andhra handloom cotton saree', '5208', 5.00, 'Cotton', 'Nizam Zari Border', true, true),
  ('33333333-3333-4333-8333-333333333304', '11111111-1111-4111-8111-111111111101', 'Banarasi Georgette Party Saree', 'Sarees', 'Party Wear', 'Varanasi Looms', 'Lightweight georgette saree with silver zari floral jaal', '5407', 5.00, 'Georgette', 'Zari Meenakari Border', true, true),
  ('33333333-3333-4333-8333-333333333305', '11111111-1111-4111-8111-111111111101', 'Peter England Formal Linen Shirt', 'Shirts', 'Formal Shirts', 'Peter England', 'Slim fit pure cotton-linen blend office wear shirt', '6205', 12.00, NULL, NULL, false, true),
  ('33333333-3333-4333-8333-333333333306', '11111111-1111-4111-8111-111111111101', 'Ramraj Pure Cotton Checks Shirt', 'Shirts', 'Casual Shirts', 'Ramraj Cotton', '100% combed cotton checks casual & festive shirt', '6205', 5.00, NULL, NULL, false, true),
  ('33333333-3333-4333-8333-333333333307', '11111111-1111-4111-8111-111111111101', 'Allen Solly Oxford Casual Shirt', 'Shirts', 'Casual Shirts', 'Allen Solly', 'Washed Oxford weave button-down shirt', '6205', 12.00, NULL, NULL, false, true),
  ('33333333-3333-4333-8333-333333333308', '11111111-1111-4111-8111-111111111101', 'Raymond Stretch Formal Trouser', 'Shirts', 'Formal Pants', 'Raymond', 'Poly-viscose wrinkle-resistant formal trousers', '6203', 12.00, NULL, NULL, false, true),
  ('33333333-3333-4333-8333-333333333309', '11111111-1111-4111-8111-111111111101', 'Biba Anarkali Embroidered Kurti', 'Kurtis', 'Festive Kurtis', 'Biba', 'Rayon flared Anarkali kurti with gold foil print', '6204', 12.00, NULL, NULL, false, true),
  ('33333333-3333-4333-8333-333333333310', '11111111-1111-4111-8111-111111111101', 'Aurelia Straight Cotton Kurti', 'Kurtis', 'Daily Kurtis', 'Aurelia', 'Straight cut breathable office & college kurti', '6204', 5.00, NULL, NULL, false, true),
  ('33333333-3333-4333-8333-333333333311', '11111111-1111-4111-8111-111111111101', 'Kalamkari Printed Kurti Set', 'Kurtis', 'Kurti Sets', 'Jaipur Vastra', 'Authentic Kalamkari cotton kurti with matching palazzo', '6204', 5.00, NULL, NULL, false, true),
  ('33333333-3333-4333-8333-333333333312', '11111111-1111-4111-8111-111111111101', 'Boys Ethnic Kurta Pyjama Set', 'Kids Wear', 'Ethnic Kids', 'Little Nawab', 'Festive silk-blend kurta with dhoti/pyjama for boys', '6205', 5.00, NULL, NULL, false, true),
  ('33333333-3333-4333-8333-333333333313', '11111111-1111-4111-8111-111111111101', 'Girls Pattu Pavadai Set', 'Kids Wear', 'Girls Ethnic', 'Kanchi Kids', 'Traditional South Indian pattu pavadai sattai', '6204', 5.00, 'Art Silk', 'Zari Border', false, true),
  ('33333333-3333-4333-8333-333333333314', '11111111-1111-4111-8111-111111111101', 'Bata Classic Leather Loafer', 'Footwear', 'Men Formal', 'Bata', 'Cushioned formal slip-on leather shoes', '6403', 12.00, NULL, NULL, false, true),
  ('33333333-3333-4333-8333-333333333315', '11111111-1111-4111-8111-111111111101', 'Metro Kolhapuri Ethnic Wedge', 'Footwear', 'Women Ethnic', 'Metro', 'Handcrafted gold-toned festive wedge sandals', '6404', 12.00, NULL, NULL, false, true),
  ('33333333-3333-4333-8333-333333333316', '11111111-1111-4111-8111-111111111101', 'Kalamkari Pure Silk Dupatta', 'Accessories', 'Dupattas', 'Srikalahasti Arts', 'Hand-painted Kalamkari silk stole/dupatta', '6214', 5.00, NULL, NULL, false, true);

-- Product Variants (28 variants with realistic Visakhapatnam pricing & low-stock items)
INSERT INTO product_variants (id, product_id, shop_id, size, color, sku, barcode, cost_price, selling_price, mrp, stock_qty, reorder_threshold, last_sold_at)
VALUES
  ('44444444-4444-4444-8444-444444444401', '33333333-3333-4333-8333-333333333301', '11111111-1111-4111-8111-111111111101', 'Free Size', 'Crimson Red', 'SLT-UPP-RED-01', '8901234000011', 6200.00, 8450.00, 9500.00, 7, 3, NOW() - INTERVAL '1 day'),
  ('44444444-4444-4444-8444-444444444402', '33333333-3333-4333-8333-333333333301', '11111111-1111-4111-8111-111111111101', 'Free Size', 'Peacock Blue', 'SLT-UPP-BLU-02', '8901234000028', 6200.00, 8450.00, 9500.00, 2, 3, NOW()),
  ('44444444-4444-4444-8444-444444444403', '33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111101', 'Free Size', 'Royal Maroon', 'SLT-KAN-MAR-01', '8901234000035', 11500.00, 15500.00, 17500.00, 4, 2, NOW() - INTERVAL '2 days'),
  ('44444444-4444-4444-8444-444444444404', '33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111101', 'Free Size', 'Mustard Gold', 'SLT-KAN-GLD-02', '8901234000042', 11800.00, 15900.00, 18000.00, 1, 2, NOW()),
  ('44444444-4444-4444-8444-444444444405', '33333333-3333-4333-8333-333333333303', '11111111-1111-4111-8111-111111111101', 'Free Size', 'Sea Green', 'SLT-MNG-GRN-01', '8901234000059', 920.00, 1450.00, 1650.00, 18, 5, NOW() - INTERVAL '1 day'),
  ('44444444-4444-4444-8444-444444444406', '33333333-3333-4333-8333-333333333303', '11111111-1111-4111-8111-111111111101', 'Free Size', 'Indigo Blue', 'SLT-MNG-IND-02', '8901234000066', 920.00, 1450.00, 1650.00, 14, 5, NOW() - INTERVAL '3 days'),
  ('44444444-4444-4444-8444-444444444407', '33333333-3333-4333-8333-333333333304', '11111111-1111-4111-8111-111111111101', 'Free Size', 'Emerald Wine', 'SLT-BAN-WIN-01', '8901234000073', 2400.00, 3650.00, 4200.00, 9, 4, NOW() - INTERVAL '2 days'),
  ('44444444-4444-4444-8444-444444444408', '33333333-3333-4333-8333-333333333305', '11111111-1111-4111-8111-111111111101', 'M', 'White', 'SLT-PE-WHT-M', '8901234000080', 980.00, 1599.00, 1799.00, 15, 5, NOW()),
  ('44444444-4444-4444-8444-444444444409', '33333333-3333-4333-8333-333333333305', '11111111-1111-4111-8111-111111111101', 'L', 'White', 'SLT-PE-WHT-L', '8901234000097', 980.00, 1599.00, 1799.00, 3, 5, NOW()),
  ('44444444-4444-4444-8444-444444444410', '33333333-3333-4333-8333-333333333305', '11111111-1111-4111-8111-111111111101', 'XL', 'Sky Blue', 'SLT-PE-SKY-XL', '8901234000103', 980.00, 1599.00, 1799.00, 11, 5, NOW() - INTERVAL '4 days'),
  ('44444444-4444-4444-8444-444444444411', '33333333-3333-4333-8333-333333333306', '11111111-1111-4111-8111-111111111101', 'L', 'Ivory Checks', 'SLT-RAM-CHK-L', '8901234000110', 620.00, 995.00, 1150.00, 22, 6, NOW() - INTERVAL '1 day'),
  ('44444444-4444-4444-8444-444444444412', '33333333-3333-4333-8333-333333333306', '11111111-1111-4111-8111-111111111101', 'XXL', 'Ivory Checks', 'SLT-RAM-CHK-XXL', '8901234000127', 650.00, 1050.00, 1200.00, 4, 6, NOW() - INTERVAL '5 days'),
  ('44444444-4444-4444-8444-444444444413', '33333333-3333-4333-8333-333333333307', '11111111-1111-4111-8111-111111111101', 'M', 'Navy Blue', 'SLT-AS-NAV-M', '8901234000134', 1150.00, 1899.00, 2199.00, 12, 4, NOW() - INTERVAL '2 days'),
  ('44444444-4444-4444-8444-444444444414', '33333333-3333-4333-8333-333333333307', '11111111-1111-4111-8111-111111111101', 'L', 'Olive Green', 'SLT-AS-OLV-L', '8901234000141', 1150.00, 1899.00, 2199.00, 8, 4, NOW() - INTERVAL '6 days'),
  ('44444444-4444-4444-8444-444444444415', '33333333-3333-4333-8333-333333333308', '11111111-1111-4111-8111-111111111101', '32', 'Charcoal Grey', 'SLT-RAY-CHR-32', '8901234000158', 1100.00, 1799.00, 1999.00, 14, 5, NOW()),
  ('44444444-4444-4444-8444-444444444416', '33333333-3333-4333-8333-333333333308', '11111111-1111-4111-8111-111111111101', '34', 'Black', 'SLT-RAY-BLK-34', '8901234000165', 1100.00, 1799.00, 1999.00, 3, 5, NOW() - INTERVAL '1 day'),
  ('44444444-4444-4444-8444-444444444417', '33333333-3333-4333-8333-333333333309', '11111111-1111-4111-8111-111111111101', 'M', 'Rani Pink', 'SLT-BIB-PNK-M', '8901234000172', 1350.00, 2199.00, 2499.00, 10, 4, NOW()),
  ('44444444-4444-4444-8444-444444444418', '33333333-3333-4333-8333-333333333309', '11111111-1111-4111-8111-111111111101', 'L', 'Teal Blue', 'SLT-BIB-TEL-L', '8901234000189', 1350.00, 2199.00, 2499.00, 6, 4, NOW() - INTERVAL '3 days'),
  ('44444444-4444-4444-8444-444444444419', '33333333-3333-4333-8333-333333333310', '11111111-1111-4111-8111-111111111101', 'S', 'Mustard', 'SLT-AUR-MST-S', '8901234000196', 540.00, 899.00, 999.00, 16, 5, NOW() - INTERVAL '2 days'),
  ('44444444-4444-4444-8444-444444444420', '33333333-3333-4333-8333-333333333310', '11111111-1111-4111-8111-111111111101', 'XL', 'Coral Red', 'SLT-AUR-COR-XL', '8901234000202', 540.00, 899.00, 999.00, 9, 5, NOW() - INTERVAL '4 days'),
  ('44444444-4444-4444-8444-444444444421', '33333333-3333-4333-8333-333333333311', '11111111-1111-4111-8111-111111111101', 'L', 'Rust Maroon', 'SLT-KAL-RST-L', '8901234000219', 820.00, 1390.00, 1590.00, 11, 4, NOW() - INTERVAL '1 day'),
  ('44444444-4444-4444-8444-444444444422', '33333333-3333-4333-8333-333333333312', '11111111-1111-4111-8111-111111111101', '6-7Y', 'Gold Cream', 'SLT-KID-KRT-6Y', '8901234000226', 550.00, 950.00, 1100.00, 13, 5, NOW() - INTERVAL '5 days'),
  ('44444444-4444-4444-8444-444444444423', '33333333-3333-4333-8333-333333333313', '11111111-1111-4111-8111-111111111101', '4-5Y', 'Parrot Green', 'SLT-KID-PAV-4Y', '8901234000233', 780.00, 1350.00, 1550.00, 8, 4, NOW() - INTERVAL '2 days'),
  ('44444444-4444-4444-8444-444444444424', '33333333-3333-4333-8333-333333333314', '11111111-1111-4111-8111-111111111101', 'UK 8', 'Tan Brown', 'SLT-BAT-TAN-8', '8901234000240', 1100.00, 1799.00, 1999.00, 6, 3, NOW() - INTERVAL '3 days'),
  ('44444444-4444-4444-8444-444444444425', '33333333-3333-4333-8333-333333333314', '11111111-1111-4111-8111-111111111101', 'UK 9', 'Black', 'SLT-BAT-BLK-9', '8901234000257', 1100.00, 1799.00, 1999.00, 2, 3, NOW() - INTERVAL '4 days'),
  ('44444444-4444-4444-8444-444444444426', '33333333-3333-4333-8333-333333333315', '11111111-1111-4111-8111-111111111101', 'UK 6', 'Antique Gold', 'SLT-MET-GLD-6', '8901234000264', 750.00, 1299.00, 1499.00, 7, 3, NOW() - INTERVAL '1 day'),
  ('44444444-4444-4444-8444-444444444427', '33333333-3333-4333-8333-333333333316', '11111111-1111-4111-8111-111111111101', 'Free Size', 'Mustard & Black', 'SLT-DUP-KAL-01', '8901234000271', 420.00, 750.00, 899.00, 19, 5, NOW());

-- Customers (9 Visakhapatnam customers)
INSERT INTO customers (id, shop_id, name, phone, email, address, loyalty_points, total_purchases)
VALUES
  ('55555555-5555-4555-8555-555555555501', '11111111-1111-4111-8111-111111111101', 'Satyavati Rao', '9848011223', 'satyavati.rao@gmail.com', 'MVP Colony Sector 4, Visakhapatnam', 420, 28450.00),
  ('55555555-5555-4555-8555-555555555502', '11111111-1111-4111-8111-111111111101', 'Venkata Ramana Murthy', '9949123456', 'vrmurthy@yahoo.com', 'Seethammadhara, Visakhapatnam', 310, 19200.00),
  ('55555555-5555-4555-8555-555555555503', '11111111-1111-4111-8111-111111111101', 'Lakshmi Narayana', '9866234567', NULL, 'Dwaraka Nagar 2nd Lane, Visakhapatnam', 150, 11400.00),
  ('55555555-5555-4555-8555-555555555504', '11111111-1111-4111-8111-111111111101', 'Anitha Reddy', '9701345678', 'anitha.reddy@gmail.com', 'Madhurawada PM Palem, Visakhapatnam', 560, 36900.00),
  ('55555555-5555-4555-8555-555555555505', '11111111-1111-4111-8111-111111111101', 'Prakash Babu', '9440456789', NULL, 'Gajuwaka Main Road, Visakhapatnam', 95, 7650.00),
  ('55555555-5555-4555-8555-555555555506', '11111111-1111-4111-8111-111111111101', 'Bhavani Prasad', '9849567890', 'bhavani.p@outlook.com', 'Siripuram Junction, Visakhapatnam', 240, 16800.00),
  ('55555555-5555-4555-8555-555555555507', '11111111-1111-4111-8111-111111111101', 'Harika Varma', '9177678901', 'harika.varma@gmail.com', 'Beach Road Pandurangapuram, Visakhapatnam', 180, 12950.00),
  ('55555555-5555-4555-8555-555555555508', '11111111-1111-4111-8111-111111111101', 'Narasimha Rao K', '9390789012', NULL, 'NAD Kotha Road, Visakhapatnam', 60, 4850.00),
  ('55555555-5555-4555-8555-555555555509', '11111111-1111-4111-8111-111111111101', 'Divya Sree', '9000890123', 'divya.sree@gmail.com', 'Waltair Uplands, Visakhapatnam', 275, 18400.00);

-- Suppliers (6 wholesalers from Surat, Mumbai, Chennai, Hyderabad, Vijayawada, Tiruppur)
INSERT INTO suppliers (id, shop_id, name, company, phone, email, address, city, gstin, categories)
VALUES
  ('66666666-6666-4666-8666-666666666601', '11111111-1111-4111-8111-111111111101', 'Ramesh Agarwal', 'Surat Silk & Zari House', '9825011122', 'sales@suratsilkhouse.com', 'Ring Road Textile Market, Shop 412', 'Surat', '24AABCS9876D1Z2', ARRAY['Sarees','Kurtis','Accessories']),
  ('66666666-6666-4666-8666-666666666602', '11111111-1111-4111-8111-111111111101', 'Mahesh Shah', 'Dadaji Readymade Distributors', '9820122233', 'orders@dadajidist.in', 'Mulji Jetha Market, Kalbadevi', 'Mumbai', '27AABCD4567E1Z8', ARRAY['Shirts','Kids Wear']),
  ('66666666-6666-4666-8666-666666666603', '11111111-1111-4111-8111-111111111101', 'Subramanian Iyer', 'Kanchi Handloom Silks Wholesale', '9840233344', 'kanchi@handloomsilks.in', 'Ranganathan Street, T Nagar', 'Chennai', '33AABCK3344F1Z1', ARRAY['Sarees','Kids Wear']),
  ('66666666-6666-4666-8666-666666666604', '11111111-1111-4111-8111-111111111101', 'Kiran Kumar', 'Charminar Ethnic & Footwear Hub', '9849344455', 'kiran@charminarhub.in', 'Madina Market, Rikab Gunj', 'Hyderabad', '36AABCC7788G1Z9', ARRAY['Kurtis','Footwear','Accessories']),
  ('66666666-6666-4666-8666-666666666605', '11111111-1111-4111-8111-111111111101', 'Srinivasa Rao', 'Coastal Andhra Handloom Mart', '9848455566', 'info@coastalhandloom.in', 'Besant Road, Governorpet', 'Vijayawada', '37AABCA1122H1Z3', ARRAY['Sarees','Shirts']),
  ('66666666-6666-4666-8666-666666666606', '11111111-1111-4111-8111-111111111101', 'Karthik Raja', 'Tiruppur Cotton Mills Agency', '9894566677', 'dispatch@tiruppurcotton.in', 'Avinashi Road', 'Tiruppur', '33AABCT5544J1Z4', ARRAY['Shirts','Kids Wear']);

-- Sales (Last 7 days)
INSERT INTO sales (id, shop_id, customer_id, invoice_number, subtotal, discount_amount, cgst_amount, sgst_amount, total_amount, payment_mode, cash_amount, upi_amount, card_amount, udhar_amount, is_return, notes, created_by, created_at)
VALUES
  ('77777777-7777-4777-8777-777777777701', '11111111-1111-4111-8111-111111111101', '55555555-5555-4555-8555-555555555501', 'SLT-2026-1001', 8450.00, 450.00, 200.00, 200.00, 8400.00, 'Split', 0.00, 5000.00, 0.00, 3400.00, false, 'Wedding purchase - balance on udhar', '22222222-2222-4222-8222-222222222201', NOW()),
  ('77777777-7777-4777-8777-777777777702', '11111111-1111-4111-8111-111111111101', '55555555-5555-4555-8555-555555555504', 'SLT-2026-1002', 3398.00, 0.00, 203.88, 203.88, 3805.76, 'UPI', 0.00, 3805.76, 0.00, 0.00, false, 'Office shirts & trousers', '22222222-2222-4222-8222-222222222203', NOW()),
  ('77777777-7777-4777-8777-777777777703', '11111111-1111-4111-8111-111111111101', '55555555-5555-4555-8555-555555555502', 'SLT-2026-1003', 15900.00, 900.00, 375.00, 375.00, 15750.00, 'Card', 0.00, 0.00, 15750.00, 0.00, false, 'Kanchipuram bridal saree', '22222222-2222-4222-8222-222222222201', NOW() - INTERVAL '1 day'),
  ('77777777-7777-4777-8777-777777777704', '11111111-1111-4111-8111-111111111101', '55555555-5555-4555-8555-555555555503', 'SLT-2026-1004', 2900.00, 100.00, 70.00, 70.00, 2940.00, 'Udhar', 0.00, 0.00, 0.00, 2940.00, false, 'Monthly account credit', '22222222-2222-4222-8222-222222222202', NOW() - INTERVAL '2 days'),
  ('77777777-7777-4777-8777-777777777705', '11111111-1111-4111-8111-111111111101', '55555555-5555-4555-8555-555555555506', 'SLT-2026-1005', 3650.00, 0.00, 91.25, 91.25, 3832.50, 'Cash', 3832.50, 0.00, 0.00, 0.00, false, 'Banarasi party saree', '22222222-2222-4222-8222-222222222203', NOW() - INTERVAL '3 days'),
  ('77777777-7777-4777-8777-777777777706', '11111111-1111-4111-8111-111111111101', '55555555-5555-4555-8555-555555555505', 'SLT-2026-1006', 2990.00, 150.00, 100.00, 100.00, 3040.00, 'Split', 1040.00, 0.00, 0.00, 2000.00, false, 'Formal + casual wear', '22222222-2222-4222-8222-222222222201', NOW() - INTERVAL '4 days'),
  ('77777777-7777-4777-8777-777777777707', '11111111-1111-4111-8111-111111111101', '55555555-5555-4555-8555-555555555507', 'SLT-2026-1007', 4398.00, 200.00, 251.88, 251.88, 4701.76, 'UPI', 0.00, 4701.76, 0.00, 0.00, false, 'Festive kurtis for family', '22222222-2222-4222-8222-222222222202', NOW() - INTERVAL '5 days'),
  ('77777777-7777-4777-8777-777777777708', '11111111-1111-4111-8111-111111111101', '55555555-5555-4555-8555-555555555509', 'SLT-2026-1008', 2699.00, 0.00, 117.45, 117.45, 2933.90, 'Cash', 2933.90, 0.00, 0.00, 0.00, false, 'Kids ethnic + footwear', '22222222-2222-4222-8222-222222222203', NOW() - INTERVAL '6 days');

-- Sale Items
INSERT INTO sale_items (id, sale_id, variant_id, product_name, variant_info, quantity, unit_price, discount_percent, gst_percent, cgst_amount, sgst_amount, line_total)
VALUES
  ('78787878-7878-4787-8787-787878787801', '77777777-7777-4777-8777-777777777701', '44444444-4444-4444-8444-444444444402', 'Uppada Pattu Bridal Saree', 'Free Size / Peacock Blue', 1, 8450.00, 5.33, 5.00, 200.00, 200.00, 8400.00),
  ('78787878-7878-4787-8787-787878787802', '77777777-7777-4777-8777-777777777702', '44444444-4444-4444-8444-444444444408', 'Peter England Formal Linen Shirt', 'M / White', 1, 1599.00, 0.00, 12.00, 95.94, 95.94, 1790.88),
  ('78787878-7878-4787-8787-787878787803', '77777777-7777-4777-8777-777777777702', '44444444-4444-4444-8444-444444444415', 'Raymond Stretch Formal Trouser', '32 / Charcoal Grey', 1, 1799.00, 0.00, 12.00, 107.94, 107.94, 2014.88),
  ('78787878-7878-4787-8787-787878787804', '77777777-7777-4777-8777-777777777703', '44444444-4444-4444-8444-444444444404', 'Kanchipuram Pure Silk Saree', 'Free Size / Mustard Gold', 1, 15900.00, 5.66, 5.00, 375.00, 375.00, 15750.00),
  ('78787878-7878-4787-8787-787878787805', '77777777-7777-4777-8777-777777777704', '44444444-4444-4444-8444-444444444405', 'Mangalagiri Cotton Handloom Saree', 'Free Size / Sea Green', 2, 1450.00, 3.45, 5.00, 70.00, 70.00, 2940.00),
  ('78787878-7878-4787-8787-787878787806', '77777777-7777-4777-8777-777777777705', '44444444-4444-4444-8444-444444444407', 'Banarasi Georgette Party Saree', 'Free Size / Emerald Wine', 1, 3650.00, 0.00, 5.00, 91.25, 91.25, 3832.50),
  ('78787878-7878-4787-8787-787878787807', '77777777-7777-4777-8777-777777777706', '44444444-4444-4444-8444-444444444411', 'Ramraj Pure Cotton Checks Shirt', 'L / Ivory Checks', 2, 995.00, 5.00, 5.00, 47.26, 47.26, 1985.02),
  ('78787878-7878-4787-8787-787878787808', '77777777-7777-4777-8777-777777777706', '44444444-4444-4444-8444-444444444427', 'Kalamkari Pure Silk Dupatta', 'Free Size / Mustard & Black', 1, 1000.00, 5.00, 5.00, 52.74, 52.74, 1054.98),
  ('78787878-7878-4787-8787-787878787809', '77777777-7777-4777-8777-777777777707', '44444444-4444-4444-8444-444444444417', 'Biba Anarkali Embroidered Kurti', 'M / Rani Pink', 2, 2199.00, 4.55, 12.00, 251.88, 251.88, 4701.76),
  ('78787878-7878-4787-8787-787878787810', '77777777-7777-4777-8777-777777777708', '44444444-4444-4444-8444-444444444423', 'Girls Pattu Pavadai Set', '4-5Y / Parrot Green', 1, 1350.00, 0.00, 5.00, 33.75, 33.75, 1417.50),
  ('78787878-7878-4787-8787-787878787811', '77777777-7777-4777-8777-777777777708', '44444444-4444-4444-8444-444444444426', 'Metro Kolhapuri Ethnic Wedge', 'UK 6 / Antique Gold', 1, 1299.00, 0.00, 12.00, 83.70, 83.70, 1516.40);

-- Udhar Transactions
INSERT INTO udhar_transactions (id, shop_id, customer_id, sale_id, type, amount, balance_after, notes, created_at)
VALUES
  ('81818181-8181-4818-8818-818181818101', '11111111-1111-4111-8111-111111111101', '55555555-5555-4555-8555-555555555501', NULL, 'credit', 2500.00, 2500.00, 'Previous festival saree balance', NOW() - INTERVAL '12 days'),
  ('81818181-8181-4818-8818-818181818102', '11111111-1111-4111-8111-111111111101', '55555555-5555-4555-8555-555555555501', NULL, 'payment', 1000.00, 1500.00, 'Part UPI settlement', NOW() - INTERVAL '7 days'),
  ('81818181-8181-4818-8818-818181818103', '11111111-1111-4111-8111-111111111101', '55555555-5555-4555-8555-555555555501', '77777777-7777-4777-8777-777777777701', 'credit', 3400.00, 4900.00, 'Uppada Pattu split bill credit', NOW()),
  ('81818181-8181-4818-8818-818181818104', '11111111-1111-4111-8111-111111111101', '55555555-5555-4555-8555-555555555503', '77777777-7777-4777-8777-777777777704', 'credit', 2940.00, 2940.00, 'Mangalagiri sarees on credit', NOW() - INTERVAL '2 days'),
  ('81818181-8181-4818-8818-818181818105', '11111111-1111-4111-8111-111111111101', '55555555-5555-4555-8555-555555555505', '77777777-7777-4777-8777-777777777706', 'credit', 2000.00, 2000.00, 'Shirt & dupatta udhar balance', NOW() - INTERVAL '4 days'),
  ('81818181-8181-4818-8818-818181818106', '11111111-1111-4111-8111-111111111101', '55555555-5555-4555-8555-555555555508', NULL, 'credit', 1850.00, 1850.00, 'Formal trouser credit', NOW() - INTERVAL '10 days');

-- Purchases & Purchase Items
INSERT INTO purchases (id, shop_id, supplier_id, po_number, total_amount, status, notes, received_at)
VALUES (
  '82828282-8282-4828-8828-828282828201',
  '11111111-1111-4111-8111-111111111101',
  '66666666-6666-4666-8666-666666666603',
  'PO-SLT-2026-041',
  84000.00,
  'received',
  'Karthika Masam & Wedding Silk Restock',
  NOW() - INTERVAL '10 days'
);

INSERT INTO purchase_items (id, purchase_id, variant_id, quantity, cost_price, received_qty)
VALUES
  ('83838383-8383-4838-8838-838383838301', '82828282-8282-4828-8828-828282828201', '44444444-4444-4444-8444-444444444401', 6, 6200.00, 6),
  ('83838383-8383-4838-8838-838383838302', '82828282-8282-4828-8828-828282828201', '44444444-4444-4444-8444-444444444403', 4, 11700.00, 4);

-- Tailoring Jobs
INSERT INTO tailoring_jobs (id, shop_id, sale_id, customer_id, job_type, description, tailor_name, charges, due_date, status, notes)
VALUES
  ('84848484-8484-4848-8848-848484848401', '11111111-1111-4111-8111-111111111101', '77777777-7777-4777-8777-777777777701', '55555555-5555-4555-8555-555555555501', 'fall-pico', 'Saree fall stitching and zig-zag pico with matching silk thread', 'Master Appa Rao', 250.00, CURRENT_DATE + 1, 'Pending', 'Customer requested urgent delivery before evening'),
  ('84848484-8484-4848-8848-848484848402', '11111111-1111-4111-8111-111111111101', '77777777-7777-4777-8777-777777777702', '55555555-5555-4555-8555-555555555504', 'hemming', 'Trouser length alteration to 39.5 inches', 'Tailor Satyam', 120.00, CURRENT_DATE, 'Ready', 'Pressed and packed at counter'),
  ('84848484-8484-4848-8848-848484848403', '11111111-1111-4111-8111-111111111101', '77777777-7777-4777-8777-777777777703', '55555555-5555-4555-8555-555555555502', 'maggam', 'Bridal blouse maggam zardosi border work', 'Vijaya Maggam Boutique', 1800.00, CURRENT_DATE + 4, 'Pending', 'Design ref #MK-14 with peacock motif'),
  ('84848484-8484-4848-8848-848484848404', '11111111-1111-4111-8111-111111111101', '77777777-7777-4777-8777-777777777707', '55555555-5555-4555-8555-555555555507', 'fitting', 'Anarkali waist & sleeve fitting', 'Master Appa Rao', 180.00, CURRENT_DATE - 1, 'Delivered', 'Picked up by customer');

-- Expenses
INSERT INTO expenses (id, shop_id, category, description, amount, payment_mode, created_by, created_at)
VALUES
  ('85858585-8585-4858-8858-858585858501', '11111111-1111-4111-8111-111111111101', 'chai_snacks', 'Evening tea & biscuits for staff and bridal customers', 180.00, 'Cash', '22222222-2222-4222-8222-222222222203', NOW()),
  ('85858585-8585-4858-8858-858585858502', '11111111-1111-4111-8111-111111111101', 'transport', 'RTC Complex parcel auto & porter charges for Surat bale', 450.00, 'Cash', '22222222-2222-4222-8222-222222222202', NOW() - INTERVAL '1 day'),
  ('85858585-8585-4858-8858-858585858503', '11111111-1111-4111-8111-111111111101', 'electricity', 'APEPDCL showroom monthly power bill', 4850.00, 'UPI', '22222222-2222-4222-8222-222222222201', NOW() - INTERVAL '3 days'),
  ('85858585-8585-4858-8858-858585858504', '11111111-1111-4111-8111-111111111101', 'staff_advance', 'Festival advance to Raju Naidu', 2000.00, 'Cash', '22222222-2222-4222-8222-222222222201', NOW() - INTERVAL '4 days'),
  ('85858585-8585-4858-8858-858585858505', '11111111-1111-4111-8111-111111111101', 'tailoring', 'Bulk fall-pico thread & lining cloth purchase', 620.00, 'Cash', '22222222-2222-4222-8222-222222222202', NOW() - INTERVAL '5 days');

-- Automation Rules
INSERT INTO automation_rules (id, shop_id, name, type, is_enabled, config, last_run_at)
VALUES
  ('86868686-8686-4868-8868-868686868601', '11111111-1111-4111-8111-111111111101', 'Daily Low Stock Silk & Shirt Alert', 'low_stock_alert', true, '{"threshold_override": null, "notify_whatsapp": true, "time": "09:30"}', NOW() - INTERVAL '1 day'),
  ('86868686-8686-4868-8868-868686868602', '11111111-1111-4111-8111-111111111101', 'Nightly EOD Cash & UPI Summary', 'eod_summary', true, '{"send_at": "21:30", "include_expenses": true, "recipient": "9848112233"}', NOW() - INTERVAL '1 day'),
  ('86868686-8686-4868-8868-868686868603', '11111111-1111-4111-8111-111111111101', 'Weekly Udhar Payment Reminder', 'udhar_reminder', true, '{"min_balance": 1000, "grace_days": 7, "channel": "whatsapp"}', NOW() - INTERVAL '3 days'),
  ('86868686-8686-4868-8868-868686868604', '11111111-1111-4111-8111-111111111101', 'Dead Size Clearance Discount Suggestion', 'dead_size_clearance', false, '{"unsold_days": 45, "suggested_discount": 15}', NULL);

-- Voice Audit Logs
INSERT INTO voice_audit_logs (id, shop_id, user_id, transcript, intent, action_type, action_data, was_confirmed)
VALUES
  ('87878787-8787-4878-8878-878787878701', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Add 180 rupees chai snacks expense in cash', 'log_expense', 'create_expense', '{"category":"chai_snacks","amount":180,"payment_mode":"Cash"}', true);
