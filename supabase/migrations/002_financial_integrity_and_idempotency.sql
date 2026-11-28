-- ============================================================================
-- NYEE 2.0 Migration 002: Financial Transaction Integrity & Idempotency
-- Safe, additive, idempotent migration.
-- ============================================================================

-- 1. Idempotency key on sales to prevent duplicate bills
ALTER TABLE sales
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_sales_shop_idempotency
  ON sales(shop_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 2. Upgrade create_sale_atomic with idempotency_key support
CREATE OR REPLACE FUNCTION public.create_sale_atomic(
  p_customer_id UUID,
  p_invoice_number TEXT,
  p_payment_mode TEXT,
  p_items JSONB,
  p_notes TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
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
  v_existing_id UUID;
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

  IF p_idempotency_key IS NOT NULL THEN
    SELECT id INTO v_existing_id
    FROM public.sales
    WHERE shop_id = v_shop_id AND idempotency_key = p_idempotency_key
    LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
      RETURN v_existing_id;
    END IF;
  END IF;

  INSERT INTO public.sales (
    shop_id, customer_id, invoice_number, subtotal, cgst_amount, sgst_amount,
    total_amount, payment_mode, udhar_amount, notes, created_by, idempotency_key
  )
  VALUES (
    v_shop_id, p_customer_id, p_invoice_number, 0, 0, 0,
    0, p_payment_mode, 0, p_notes, v_uid, p_idempotency_key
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

-- 3. Atomic Stock Adjustment RPC (prevents negative stock and cross-shop access)
CREATE OR REPLACE FUNCTION public.adjust_stock_atomic(
  p_variant_id UUID,
  p_delta INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_shop_id UUID := public.current_user_shop_id();
  v_current INTEGER;
  v_next INTEGER;
BEGIN
  IF v_shop_id IS NULL THEN
    RAISE EXCEPTION 'No shop associated with authenticated user';
  END IF;

  SELECT stock_qty INTO v_current
  FROM public.product_variants
  WHERE id = p_variant_id AND shop_id = v_shop_id
  FOR UPDATE;

  IF v_current IS NULL THEN
    RAISE EXCEPTION 'Variant not found or access denied';
  END IF;

  v_next := v_current + p_delta;
  IF v_next < 0 THEN
    RAISE EXCEPTION 'Stock cannot become negative (current: %, delta: %)', v_current, p_delta;
  END IF;

  UPDATE public.product_variants
  SET stock_qty = v_next
  WHERE id = p_variant_id AND shop_id = v_shop_id;

  RETURN v_next;
END;
$$;

-- 4. Atomic Udhar Payment RPC
CREATE OR REPLACE FUNCTION public.record_udhar_payment_atomic(
  p_customer_id UUID,
  p_amount NUMERIC,
  p_note TEXT DEFAULT 'Udhar payment'
)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_shop_id UUID := public.current_user_shop_id();
  v_prev_balance NUMERIC(10,2) := 0;
  v_next_balance NUMERIC(10,2) := 0;
BEGIN
  IF v_shop_id IS NULL THEN
    RAISE EXCEPTION 'No shop associated with authenticated user';
  END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be positive';
  END IF;

  PERFORM 1 FROM public.customers
  WHERE id = p_customer_id AND shop_id = v_shop_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Customer not found or access denied';
  END IF;

  SELECT COALESCE(balance_after, 0) INTO v_prev_balance
  FROM public.udhar_transactions
  WHERE customer_id = p_customer_id AND shop_id = v_shop_id
  ORDER BY created_at DESC
  LIMIT 1;

  v_next_balance := GREATEST(0, v_prev_balance - p_amount);

  INSERT INTO public.udhar_transactions (
    shop_id, customer_id, type, amount, balance_after, notes
  )
  VALUES (
    v_shop_id, p_customer_id, 'payment', p_amount, v_next_balance, p_note
  );

  RETURN v_next_balance;
END;
$$;
