import { getSupabaseBrowserClient } from "./client";
import type {
  AutomationRule,
  Customer,
  Expense,
  ExpenseCategory,
  Product,
  ProductVariant,
  Purchase,
  Sale,
  Shop,
  Supplier,
  TailoringJob,
  TailoringJobStatus,
  UdharTransaction,
  User,
  VoiceAuditLog,
} from "@/lib/types";

export interface HydratedSupabaseData {
  user: User;
  shop: Shop;
  users: User[];
  products: Product[];
  customers: Customer[];
  udharTransactions: UdharTransaction[];
  sales: Sale[];
  suppliers: Supplier[];
  purchases: Purchase[];
  tailoringJobs: TailoringJob[];
  expenses: Expense[];
  automationRules: AutomationRule[];
  voiceLogs: VoiceAuditLog[];
}

export async function fetchAllShopDataFromSupabase(): Promise<{
  authenticated: boolean;
  needsOnboarding?: boolean;
  data?: HydratedSupabaseData;
}> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { authenticated: false };

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) {
    return { authenticated: false };
  }

  const { data: userRow, error: userErr } = await supabase
    .from("users")
    .select("*")
    .eq("id", session.user.id)
    .maybeSingle();

  if (userErr || !userRow || !userRow.shop_id) {
    return { authenticated: true, needsOnboarding: true };
  }

  const shopId = userRow.shop_id as string;

  const [
    shopRes,
    usersRes,
    productsRes,
    variantsRes,
    customersRes,
    udharRes,
    salesRes,
    saleItemsRes,
    suppliersRes,
    purchasesRes,
    tailoringRes,
    expensesRes,
    rulesRes,
    voiceLogsRes,
  ] = await Promise.all([
    supabase.from("shops").select("*").eq("id", shopId).single(),
    supabase.from("users").select("*").eq("shop_id", shopId),
    supabase.from("products").select("*").eq("shop_id", shopId),
    supabase.from("product_variants").select("*").eq("shop_id", shopId),
    supabase.from("customers").select("*").eq("shop_id", shopId),
    supabase.from("udhar_transactions").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }),
    supabase.from("sales").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }),
    supabase.from("sale_items").select("*"),
    supabase.from("suppliers").select("*").eq("shop_id", shopId),
    supabase.from("purchases").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }),
    supabase.from("tailoring_jobs").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }),
    supabase.from("expenses").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }),
    supabase.from("automation_rules").select("*").eq("shop_id", shopId),
    supabase.from("voice_audit_logs").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }).limit(50),
  ]);

  if (shopRes.error || !shopRes.data) {
    return { authenticated: true, needsOnboarding: true };
  }

  const s = shopRes.data;
  const shop: Shop = {
    id: s.id,
    shop_id: s.id,
    name: s.name,
    address: s.address ?? "",
    city: s.city ?? "",
    state: s.state ?? "Andhra Pradesh",
    pincode: "",
    phone: s.phone ?? "",
    gstin: s.gstin ?? "",
    upi_id: s.upi_id ?? "",
    currency: "INR",
    created_at: s.created_at,
    updated_at: s.created_at,
  };

  const variantsByProduct = new Map<string, ProductVariant[]>();
  (variantsRes.data ?? []).forEach((v) => {
    const mapped: ProductVariant = {
      id: v.id,
      shop_id: v.shop_id,
      product_id: v.product_id,
      size: v.size ?? "STD",
      color: v.color ?? "Standard",
      sku: v.sku ?? "",
      barcode: v.barcode ?? "",
      costPrice: Number(v.cost_price),
      sellingPrice: Number(v.selling_price),
      mrp: Number(v.mrp ?? v.selling_price),
      gstPercent: 5,
      stockQty: Number(v.stock_qty ?? 0),
      reorderThreshold: Number(v.reorder_threshold ?? 5),
      lastSoldAt: v.last_sold_at ?? undefined,
      created_at: v.created_at,
    };
    const arr = variantsByProduct.get(v.product_id) ?? [];
    arr.push(mapped);
    variantsByProduct.set(v.product_id, arr);
  });

  const products: Product[] = (productsRes.data ?? []).map((p) => ({
    id: p.id,
    shop_id: p.shop_id,
    name: p.name,
    category: p.category ?? "General",
    brand: p.brand ?? "House Brand",
    hsnCode: p.hsn_code ?? "",
    description: p.description ?? undefined,
    sareeFields: p.fabric_weave
      ? {
          fabric: p.fabric_weave,
          weave: p.fabric_weave,
          borderType: p.border_type ?? "",
          blousePieceIncluded: Boolean(p.blouse_piece_included),
        }
      : undefined,
    variants: variantsByProduct.get(p.id) ?? [],
    isActive: Boolean(p.is_active),
    created_at: p.created_at,
    updated_at: p.created_at,
  }));

  const udharTransactions: UdharTransaction[] = (udharRes.data ?? []).map((u) => ({
    id: u.id,
    shop_id: u.shop_id,
    customer_id: u.customer_id,
    sale_id: u.sale_id ?? undefined,
    type: u.type,
    amount: Number(u.amount),
    note: u.notes ?? undefined,
    created_by: userRow.name,
    created_at: u.created_at,
  }));

  // Compute latest udhar balance per customer from transactions
  const latestUdharByCustomer = new Map<string, number>();
  (udharRes.data ?? []).forEach((u) => {
    if (!latestUdharByCustomer.has(u.customer_id)) {
      latestUdharByCustomer.set(u.customer_id, Number(u.balance_after ?? 0));
    }
  });

  const customers: Customer[] = (customersRes.data ?? []).map((c) => ({
    id: c.id,
    shop_id: c.shop_id,
    name: c.name,
    phone: c.phone ?? "",
    email: c.email ?? undefined,
    address: c.address ?? undefined,
    udharBalance: latestUdharByCustomer.get(c.id) ?? 0,
    creditLimit: 10000,
    loyaltyPoints: Number(c.loyalty_points ?? 0),
    totalSpent: Number(c.total_purchases ?? 0),
    created_at: c.created_at,
  }));

  const itemsBySale = new Map<string, Sale["items"]>();
  (saleItemsRes.data ?? []).forEach((si) => {
    const arr = itemsBySale.get(si.sale_id) ?? [];
    arr.push({
      id: si.id,
      shop_id: shopId,
      sale_id: si.sale_id,
      product_id: "",
      variant_id: si.variant_id ?? "",
      productName: si.product_name,
      variantLabel: si.variant_info ?? "",
      sku: "",
      qty: Number(si.quantity),
      unitPrice: Number(si.unit_price),
      mrp: Number(si.unit_price),
      discountPercent: Number(si.discount_percent ?? 0),
      discountAmount: 0,
      taxableAmount: Number(si.unit_price) * Number(si.quantity),
      gstPercent: Number(si.gst_percent ?? 0),
      cgst: Number(si.cgst_amount ?? 0),
      sgst: Number(si.sgst_amount ?? 0),
      lineTotal: Number(si.line_total),
    });
    itemsBySale.set(si.sale_id, arr);
  });

  const customerNameMap = new Map(customers.map((c) => [c.id, c.name]));

  const sales: Sale[] = (salesRes.data ?? []).map((sl) => ({
    id: sl.id,
    shop_id: sl.shop_id,
    invoiceNumber: sl.invoice_number,
    customer_id: sl.customer_id ?? undefined,
    customerName: sl.customer_id ? customerNameMap.get(sl.customer_id) : "Walk-in Customer",
    items: itemsBySale.get(sl.id) ?? [],
    subtotal: Number(sl.subtotal),
    totalDiscount: Number(sl.discount_amount ?? 0),
    cgstTotal: Number(sl.cgst_amount ?? 0),
    sgstTotal: Number(sl.sgst_amount ?? 0),
    roundOff: 0,
    grandTotal: Number(sl.total_amount),
    paymentMethod: sl.payment_mode ?? "Cash",
    amountPaid: Number(sl.total_amount),
    udharAmount: Number(sl.udhar_amount ?? 0),
    cashierId: sl.created_by ?? userRow.id,
    cashierName: userRow.name,
    status: sl.is_return ? "Returned" : "Completed",
    notes: sl.notes ?? undefined,
    created_at: sl.created_at,
  }));

  const suppliers: Supplier[] = (suppliersRes.data ?? []).map((sup) => ({
    id: sup.id,
    shop_id: sup.shop_id,
    name: sup.name,
    contactPerson: sup.company ?? sup.name,
    phone: sup.phone ?? "",
    email: sup.email ?? undefined,
    address: sup.address ?? "",
    city: sup.city ?? "",
    gstin: sup.gstin ?? undefined,
    paymentTermsDays: 30,
    outstandingPayable: 0,
    categories: sup.categories ?? [],
    created_at: sup.created_at,
  }));

  const purchases: Purchase[] = (purchasesRes.data ?? []).map((po) => ({
    id: po.id,
    shop_id: po.shop_id,
    supplier_id: po.supplier_id ?? "",
    supplierName: suppliers.find((sp) => sp.id === po.supplier_id)?.name ?? "Supplier",
    invoiceNumber: po.po_number ?? po.id.slice(0, 8),
    invoiceDate: po.created_at.split("T")[0],
    items: [],
    subtotal: Number(po.total_amount ?? 0),
    totalGst: 0,
    totalAmount: Number(po.total_amount ?? 0),
    paidAmount: 0,
    paymentStatus: po.status === "received" ? "Paid" : "Unpaid",
    notes: po.notes ?? undefined,
    created_at: po.created_at,
  }));

  const tailoringJobs: TailoringJob[] = (tailoringRes.data ?? []).map((tj) => ({
    id: tj.id,
    shop_id: tj.shop_id,
    ticketNumber: `TJ-${tj.id.slice(0, 5).toUpperCase()}`,
    customer_id: tj.customer_id ?? undefined,
    customerName: (tj.customer_id ? customerNameMap.get(tj.customer_id) : undefined) ?? "Customer",
    customerPhone: "",
    sale_id: tj.sale_id ?? undefined,
    garmentDescription: tj.description ?? "",
    type: tj.job_type ?? "other",
    status: (tj.status as TailoringJobStatus) ?? "Pending",
    tailorName: tj.tailor_name ?? "Tailor",
    charges: Number(tj.charges ?? 0),
    advancePaid: 0,
    balanceDue: Number(tj.charges ?? 0),
    dueDate: tj.due_date ?? "",
    created_at: tj.created_at,
  }));

  const expenses: Expense[] = (expensesRes.data ?? []).map((ex) => ({
    id: ex.id,
    shop_id: ex.shop_id,
    category: (ex.category === "chai_snacks"
      ? "chai"
      : ex.category === "staff_advance"
        ? "staff advance"
        : ex.category) as ExpenseCategory,
    amount: Number(ex.amount),
    description: ex.description,
    paymentMode: (ex.payment_mode as "Cash" | "UPI" | "Bank") ?? "Cash",
    recordedBy: userRow.name,
    date: ex.created_at.split("T")[0],
    created_at: ex.created_at,
  }));

  const automationRules: AutomationRule[] = (rulesRes.data ?? []).map((r) => ({
    id: r.id,
    shop_id: r.shop_id,
    name: r.name,
    description: r.type,
    trigger: r.type,
    channel: "In-App",
    isEnabled: Boolean(r.is_enabled),
    lastTriggeredAt: r.last_run_at ?? undefined,
    executionCount: 0,
    created_at: r.created_at,
  }));

  const voiceLogs: VoiceAuditLog[] = (voiceLogsRes.data ?? []).map((vl) => ({
    id: vl.id,
    shop_id: vl.shop_id,
    user_id: vl.user_id ?? userRow.id,
    transcript: vl.transcript ?? "",
    detectedIntent: vl.intent ?? "",
    entities: {},
    actionTaken: vl.action_type ?? "",
    status: vl.was_confirmed ? "Confirmed" : "Executed",
    confidence: 0.9,
    created_at: vl.created_at,
  }));

  const users: User[] = (usersRes.data ?? []).map((u) => ({
    id: u.id,
    shop_id: u.shop_id,
    name: u.name,
    email: u.email,
    phone: u.phone ?? "",
    role: u.role ?? "Cashier",
    is_active: true,
    created_at: u.created_at,
  }));

  const currentUser = users.find((u) => u.id === userRow.id) ?? users[0];

  return {
    authenticated: true,
    needsOnboarding: false,
    data: {
      user: currentUser,
      shop,
      users,
      products,
      customers,
      udharTransactions,
      sales,
      suppliers,
      purchases,
      tailoringJobs,
      expenses,
      automationRules,
      voiceLogs,
    },
  };
}

export async function dbAdjustStockAtomic(variantId: string, delta: number): Promise<number> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase not configured");
  const { data, error } = await supabase.rpc("adjust_stock_atomic", {
    p_variant_id: variantId,
    p_delta: delta,
  });
  if (error) throw new Error(error.message);
  return Number(data);
}

export async function dbCreateSaleAtomic(params: {
  customerId?: string | null;
  invoiceNumber: string;
  paymentMode: string;
  items: Array<{
    variant_id: string;
    product_name: string;
    variant_info: string;
    quantity: number;
    unit_price: number;
    discount_percent: number;
    gst_percent: number;
    cgst_amount: number;
    sgst_amount: number;
    line_total: number;
  }>;
  notes?: string;
  idempotencyKey?: string;
}): Promise<string> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase not configured");
  const { data, error } = await supabase.rpc("create_sale_atomic", {
    p_customer_id: params.customerId ?? null,
    p_invoice_number: params.invoiceNumber,
    p_payment_mode: params.paymentMode,
    p_items: params.items,
    p_notes: params.notes ?? null,
    p_idempotency_key: params.idempotencyKey ?? null,
  });
  if (error) throw new Error(error.message);
  return String(data);
}

export async function dbRecordUdharPaymentAtomic(
  customerId: string,
  amount: number,
  note?: string
): Promise<number> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase not configured");
  const { data, error } = await supabase.rpc("record_udhar_payment_atomic", {
    p_customer_id: customerId,
    p_amount: amount,
    p_note: note ?? "Udhar payment",
  });
  if (error) throw new Error(error.message);
  return Number(data);
}

export async function dbInsertExpense(params: {
  shopId: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  paymentMode: string;
  userId?: string;
}) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase not configured");
  const mappedCategory =
    params.category === "chai"
      ? "chai_snacks"
      : params.category === "staff advance"
        ? "staff_advance"
        : params.category;

  const { error } = await supabase.from("expenses").insert({
    shop_id: params.shopId,
    category: mappedCategory,
    description: params.description,
    amount: params.amount,
    payment_mode: params.paymentMode,
    created_by: params.userId ?? null,
  });
  if (error) throw new Error(error.message);
}

export async function dbInsertProductWithVariants(
  shopId: string,
  product: Omit<Product, "id" | "shop_id" | "created_at" | "updated_at">
) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase not configured");
  const { data: prodRow, error: prodErr } = await supabase
    .from("products")
    .insert({
      shop_id: shopId,
      name: product.name,
      category: product.category,
      brand: product.brand,
      hsn_code: product.hsnCode,
      fabric_weave: product.sareeFields?.fabric ?? null,
      border_type: product.sareeFields?.borderType ?? null,
      blouse_piece_included: product.sareeFields?.blousePieceIncluded ?? false,
      is_active: product.isActive,
    })
    .select("id")
    .single();
  if (prodErr || !prodRow) throw new Error(prodErr?.message ?? "Failed to create product");

  if (product.variants.length > 0) {
    const { error: varErr } = await supabase.from("product_variants").insert(
      product.variants.map((v) => ({
        product_id: prodRow.id,
        shop_id: shopId,
        size: v.size,
        color: v.color,
        sku: v.sku,
        barcode: v.barcode,
        cost_price: v.costPrice,
        selling_price: v.sellingPrice,
        mrp: v.mrp,
        stock_qty: v.stockQty,
        reorder_threshold: v.reorderThreshold,
      }))
    );
    if (varErr) throw new Error(varErr.message);
  }
  return prodRow.id as string;
}

export async function dbInsertCustomer(
  shopId: string,
  customer: { name: string; phone: string; email?: string; address?: string }
) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase not configured");
  const { error } = await supabase.from("customers").insert({
    shop_id: shopId,
    name: customer.name,
    phone: customer.phone,
    email: customer.email ?? null,
    address: customer.address ?? null,
  });
  if (error) throw new Error(error.message);
}

export async function dbUpdateShop(shopId: string, updates: Partial<Shop>) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase not configured");
  const { error } = await supabase
    .from("shops")
    .update({
      name: updates.name,
      address: updates.address,
      gstin: updates.gstin,
      upi_id: updates.upi_id,
      phone: updates.phone,
    })
    .eq("id", shopId);
  if (error) throw new Error(error.message);
}
