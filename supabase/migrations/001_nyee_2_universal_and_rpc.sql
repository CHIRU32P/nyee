-- ============================================================================
-- NYEE 2.0 Migration 001: Universal Shop Support, Onboarding & Atomic Billing
-- Safe, additive, idempotent migration preserving all existing NYEE tables.
-- ============================================================================

-- 1. Universal shop configuration columns
ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS business_type TEXT DEFAULT 'apparel',
  ADD COLUMN IF NOT EXISTS enabled_modules JSONB DEFAULT '{"variants":true,"tailoring":true,"udhar":true,"gst":true}'::jsonb;

-- 2. Flexible attributes for universal shop items (grocery, pharmacy, electronics, apparel)
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS attributes JSONB DEFAULT '{}'::jsonb;

ALTER TABLE product_variants
  ADD COLUMN IF NOT EXISTS attributes JSONB DEFAULT '{}'::jsonb;

-- 3. Secure Shop Onboarding RPC (solves RLS bootstrap for brand-new signups)
CREATE OR REPLACE FUNCTION public.create_shop_and_owner(
  p_shop_name TEXT,
  p_business_type TEXT DEFAULT 'general_retail',
  p_owner_name TEXT DEFAULT 'Owner',
  p_owner_email TEXT DEFAULT NULL,
  p_phone TEXT DEFAULT NULL,
  p_upi_id TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_shop_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to create a shop';
  END IF;

  INSERT INTO public.shops (name, business_type, phone, email, upi_id)
  VALUES (p_shop_name, COALESCE(p_business_type, 'general_retail'), p_phone, p_owner_email, p_upi_id)
  RETURNING id INTO v_shop_id;

  INSERT INTO public.users (id, shop_id, name, email, phone, role)
  VALUES (
    v_uid,
    v_shop_id,
    p_owner_name,
    COALESCE(p_owner_email, v_uid::text || '@nyee.local'),
    p_phone,
    'Owner'
  )
  ON CONFLICT (id) DO UPDATE
    SET shop_id = EXCLUDED.shop_id,
        name = EXCLUDED.name,
        role = 'Owner';

  RETURN v_shop_id;
END;
$$;

-- 4. Atomic Sale Creation + Stock Deduction + Udhar Ledger Update
CREATE OR REPLACE FUNCTION public.create_sale_atomic(
  p_customer_id UUID,
  p_invoice_number TEXT,
  p_payment_mode TEXT,
  p_items JSONB,
  p_notes TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_shop_id UUID := public.current_user_shop_id();
  v_uid UUID := auth.uid();
  v_sale_id UUID;
  v_item JSONB;
  v_variant_id UUID;
  v_qty INTEGER;
  v_stock INTEGER;
  v_subtotal NUMERIC(12,2) := 0;
  v_cgst NUMERIC(10,2) := 0;
  v_sgst NUMERIC(10,2) := 0;
  v_total NUMERIC(12,2) := 0;
  v_prev_balance NUMERIC(10,2) := 0;
BEGIN
  IF v_shop_id IS NULL THEN
    RAISE EXCEPTION 'No shop associated with authenticated user';
  END IF;

  INSERT INTO public.sales (
    shop_id, customer_id, invoice_number, subtotal, cgst_amount, sgst_amount,
    total_amount, payment_mode, udhar_amount, notes, created_by
  )
  VALUES (
    v_shop_id, p_customer_id, p_invoice_number, 0, 0, 0,
    0, p_payment_mode, 0, p_notes, v_uid
  )
  RETURNING id INTO v_sale_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_variant_id := (v_item->>'variant_id')::UUID;
    v_qty := GREATEST(1, (v_item->>'quantity')::INTEGER);

    SELECT stock_qty INTO v_stock
    FROM public.product_variants
    WHERE id = v_variant_id AND shop_id = v_shop_id
    FOR UPDATE;

    IF v_stock IS NULL THEN
      RAISE EXCEPTION 'Variant % not found for shop', v_variant_id;
    END IF;
    IF v_stock < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for variant % (available: %, requested: %)', v_variant_id, v_stock, v_qty;
    END IF;

    UPDATE public.product_variants
    SET stock_qty = stock_qty - v_qty,
        last_sold_at = NOW()
    WHERE id = v_variant_id AND shop_id = v_shop_id;

    INSERT INTO public.sale_items (
      sale_id, variant_id, product_name, variant_info, quantity,
      unit_price, discount_percent, gst_percent, cgst_amount, sgst_amount, line_total
    )
    VALUES (
      v_sale_id,
      v_variant_id,
      v_item->>'product_name',
      v_item->>'variant_info',
      v_qty,
      (v_item->>'unit_price')::NUMERIC,
      COALESCE((v_item->>'discount_percent')::NUMERIC, 0),
      COALESCE((v_item->>'gst_percent')::NUMERIC, 0),
      COALESCE((v_item->>'cgst_amount')::NUMERIC, 0),
      COALESCE((v_item->>'sgst_amount')::NUMERIC, 0),
      (v_item->>'line_total')::NUMERIC
    );

    v_subtotal := v_subtotal + ((v_item->>'unit_price')::NUMERIC * v_qty);
    v_cgst := v_cgst + COALESCE((v_item->>'cgst_amount')::NUMERIC, 0);
    v_sgst := v_sgst + COALESCE((v_item->>'sgst_amount')::NUMERIC, 0);
    v_total := v_total + (v_item->>'line_total')::NUMERIC;
  END LOOP;

  UPDATE public.sales
  SET subtotal = v_subtotal,
      cgst_amount = v_cgst,
      sgst_amount = v_sgst,
      total_amount = v_total,
      udhar_amount = CASE WHEN p_payment_mode = 'Udhar' THEN v_total ELSE 0 END
  WHERE id = v_sale_id;

  IF p_payment_mode = 'Udhar' AND p_customer_id IS NOT NULL THEN
    SELECT COALESCE(balance_after, 0) INTO v_prev_balance
    FROM public.udhar_transactions
    WHERE customer_id = p_customer_id AND shop_id = v_shop_id
    ORDER BY created_at DESC
    LIMIT 1;

    INSERT INTO public.udhar_transactions (
      shop_id, customer_id, sale_id, type, amount, balance_after, notes
    )
    VALUES (
      v_shop_id, p_customer_id, v_sale_id, 'credit', v_total,
      v_prev_balance + v_total, 'Bill ' || p_invoice_number
    );
  END IF;

  RETURN v_sale_id;
END;
$$;
