import {
  useNyeeStore,
  type NyeeStoreState,
  type VoiceDataCard,
  type VoiceLanguage,
} from "@/lib/store";
import type { Product, ProductVariant } from "@/lib/types";
import type { ParsedVoiceIntent, VoiceIntentType } from "@/lib/voice/intents";

export interface ConfirmationChangeRow {
  field: string;
  before: string;
  after: string;
}

export interface ConfirmationCardData {
  id: string;
  intent: VoiceIntentType;
  actionLabel: string;
  summary: string;
  affectedItems: Array<{
    name: string;
    detail: string;
    quantity?: number;
    amount?: number;
  }>;
  changes: ConfirmationChangeRow[];
  payload: Record<string, unknown>;
}

export interface VoiceExecutionResult {
  status: "executed" | "pending_confirmation" | "confirmed" | "cancelled" | "error";
  intent: VoiceIntentType;
  intentLabel: string;
  responseText: string;
  speechText: string;
  requiresConfirmation: boolean;
  dataCards: VoiceDataCard[];
  confirmationData?: ConfirmationCardData;
}

interface FlatVariant {
  product: Product;
  variant: ProductVariant;
}

function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

function getAllFlatVariants(products: Product[]): FlatVariant[] {
  return products
    .filter((p) => p.isActive)
    .flatMap((product) => product.variants.map((variant) => ({ product, variant })));
}

function matchVariants(
  products: Product[],
  productQuery?: string,
  color?: string,
  size?: string
): FlatVariant[] {
  const flat = getAllFlatVariants(products);
  const queryTokens = (productQuery ?? "")
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.replace(/s$/, ""))
    .filter((t) => t.length > 1);

  const scored = flat
    .map((item) => {
      const { product, variant } = item;
      const haystack =
        `${product.name} ${product.brand} ${product.category} ${variant.color} ${variant.size} ${variant.sku} ${product.sareeFields?.fabric ?? ""} ${product.sareeFields?.weave ?? ""}`.toLowerCase();
      let score = 0;

      if (color && variant.color.toLowerCase().includes(color.toLowerCase())) {
        score += 4;
      }
      if (
        size &&
        (variant.size.toLowerCase() === size.toLowerCase() ||
          variant.size.toLowerCase().startsWith(size.toLowerCase() + " "))
      ) {
        score += 4;
      }
      for (const token of queryTokens) {
        if (haystack.includes(token)) score += 3;
      }

      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length > 0) {
    const topScore = scored[0].score;
    return scored.filter((s) => s.score >= Math.max(3, topScore - 2)).map((s) => s.item);
  }

  return flat.slice(0, 4);
}

function logAudit(
  state: NyeeStoreState,
  transcript: string,
  intent: string,
  entities: Record<string, string | number | boolean>,
  actionTaken: string,
  status: "Executed" | "Confirmed" | "Cancelled" | "Failed"
) {
  state.automation.addVoiceLog({
    user_id: state.auth.currentUser?.id ?? "usr_owner_01",
    transcript,
    detectedIntent: intent,
    entities,
    actionTaken,
    status,
    confidence: 0.92,
  });
}

export function executeVoiceIntent(
  parsed: ParsedVoiceIntent,
  language: VoiceLanguage = "en-IN",
  _sourceOrStore?: "voice" | "text" | "api" | NyeeStoreState,
  overrideStore?: NyeeStoreState
): VoiceExecutionResult {
  const store =
    overrideStore ??
    (typeof _sourceOrStore === "object" && _sourceOrStore !== null
      ? _sourceOrStore
      : useNyeeStore.getState());

  switch (parsed.intent) {
    case "get_stock": {
      const matches = matchVariants(
        store.products.list,
        parsed.params.productQuery as string | undefined,
        parsed.params.color as string | undefined,
        parsed.params.size as string | undefined
      );

      if (matches.length === 0) {
        const msg =
          language === "te-IN"
            ? "మీరు అడిగిన వస్తువు స్టాక్‌లో కనిపించలేదు."
            : "No matching products found in inventory.";
        logAudit(store, parsed.rawText, parsed.intent, {}, msg, "Executed");
        return {
          status: "executed",
          intent: parsed.intent,
          intentLabel: parsed.displayText,
          responseText: msg,
          speechText: msg,
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      const totalQty = matches.reduce((sum, m) => sum + m.variant.stockQty, 0);
      const dataCards: VoiceDataCard[] = matches.slice(0, 4).map(({ product, variant }) => ({
        title: product.name,
        subtitle: `${variant.color} · Size ${variant.size} · ${variant.sku}`,
        value: `${variant.stockQty} pcs`,
        badge:
          variant.stockQty === 0
            ? "Out of Stock"
            : variant.stockQty <= variant.reorderThreshold
              ? "Low Stock"
              : "In Stock",
        badgeTone:
          variant.stockQty === 0
            ? "rose"
            : variant.stockQty <= variant.reorderThreshold
              ? "amber"
              : "green",
      }));

      const first = matches[0];
      const msg =
        language === "te-IN"
          ? `${first.product.name} (${first.variant.size}) మొత్తం ${totalQty} పీసులు స్టాక్‌లో ఉన్నాయి.`
          : `Found ${totalQty} pcs across ${matches.length} matching variant(s). Top match: ${first.product.name} (${first.variant.color}, ${first.variant.size}) has ${first.variant.stockQty} pcs.`;

      logAudit(store, parsed.rawText, parsed.intent, { totalQty }, msg, "Executed");
      return {
        status: "executed",
        intent: parsed.intent,
        intentLabel: parsed.displayText,
        responseText: msg,
        speechText: msg,
        requiresConfirmation: false,
        dataCards,
      };
    }

    case "get_daily_sales": {
      const todaySales = store.sales.todaySales;
      const totalRevenue = todaySales.reduce((s, b) => s + b.grandTotal, 0);
      const todayExpenses = store.expenses.getDailyTotal();
      const estimatedProfit = Math.round(totalRevenue * 0.34 - todayExpenses);

      const dataCards: VoiceDataCard[] = [
        {
          title: "Today's Revenue",
          subtitle: `${todaySales.length} bills generated`,
          value: formatINR(totalRevenue),
          badge: "Live",
          badgeTone: "blue",
        },
        {
          title: "Est. Net Profit",
          subtitle: `After ${formatINR(todayExpenses)} expenses`,
          value: formatINR(Math.max(0, estimatedProfit)),
          badge: "Profit",
          badgeTone: "green",
        },
      ];

      const msg =
        language === "te-IN"
          ? `ఈరోజు మొత్తం అమ్మకాలు ${formatINR(totalRevenue)} (${todaySales.length} బిల్లులు). అంచనా లాభం ${formatINR(Math.max(0, estimatedProfit))}.`
          : `Today's sales total ${formatINR(totalRevenue)} across ${todaySales.length} bills, with an estimated net profit of ${formatINR(Math.max(0, estimatedProfit))}.`;

      logAudit(store, parsed.rawText, parsed.intent, { totalRevenue }, msg, "Executed");
      return {
        status: "executed",
        intent: parsed.intent,
        intentLabel: parsed.displayText,
        responseText: msg,
        speechText: msg,
        requiresConfirmation: false,
        dataCards,
      };
    }

    case "get_best_sellers": {
      const counts = new Map<string, { name: string; qty: number; rev: number }>();
      store.sales.history.forEach((sale) => {
        sale.items.forEach((item) => {
          const prev = counts.get(item.product_id) ?? {
            name: item.productName,
            qty: 0,
            rev: 0,
          };
          counts.set(item.product_id, {
            name: item.productName,
            qty: prev.qty + item.qty,
            rev: prev.rev + item.lineTotal,
          });
        });
      });

      const top = Array.from(counts.values())
        .sort((a, b) => b.rev - a.rev)
        .slice(0, 5);

      const dataCards: VoiceDataCard[] = top.map((t, idx) => ({
        title: `#${idx + 1} ${t.name}`,
        subtitle: `${t.qty} units sold`,
        value: formatINR(t.rev),
        badge: "Top Seller",
        badgeTone: "blue",
      }));

      const msg =
        top.length > 0
          ? `Top selling item is ${top[0].name} with ${formatINR(top[0].rev)} in sales.`
          : "No sales recorded yet.";

      logAudit(store, parsed.rawText, parsed.intent, {}, msg, "Executed");
      return {
        status: "executed",
        intent: parsed.intent,
        intentLabel: parsed.displayText,
        responseText: msg,
        speechText: msg,
        requiresConfirmation: false,
        dataCards,
      };
    }

    case "get_low_stock": {
      const lowItems = store.inventory.lowStockItems;
      const dataCards: VoiceDataCard[] = lowItems.slice(0, 5).map((item) => ({
        title: item.product.name,
        subtitle: `${item.variant.size} · ${item.variant.color} (Min: ${item.variant.reorderThreshold})`,
        value: `${item.variant.stockQty} left`,
        badge: `Order +${Math.max(5, item.deficit + 5)}`,
        badgeTone: item.variant.stockQty === 0 ? "rose" : "amber",
      }));

      const msg = `There are ${lowItems.length} variant(s) at or below reorder threshold. Ready to prepare a purchase order.`;
      logAudit(store, parsed.rawText, parsed.intent, { count: lowItems.length }, msg, "Executed");
      return {
        status: "executed",
        intent: parsed.intent,
        intentLabel: parsed.displayText,
        responseText: msg,
        speechText: msg,
        requiresConfirmation: false,
        dataCards,
      };
    }

    case "get_pending_udhar": {
      const udharCustomers = store.customers.list
        .filter((c) => c.udharBalance > 0)
        .sort((a, b) => b.udharBalance - a.udharBalance);
      const total = udharCustomers.reduce((s, c) => s + c.udharBalance, 0);

      const dataCards: VoiceDataCard[] = udharCustomers.slice(0, 5).map((c) => ({
        title: c.name,
        subtitle: c.phone,
        value: formatINR(c.udharBalance),
        badge: "Pending",
        badgeTone: "rose",
      }));

      const msg =
        language === "te-IN"
          ? `మొత్తం ${udharCustomers.length} మంది కస్టమర్ల నుండి ${formatINR(total)} బాకీ రావాల్సి ఉంది.`
          : `${udharCustomers.length} customer(s) have pending Udhar totaling ${formatINR(total)}.`;

      logAudit(store, parsed.rawText, parsed.intent, { total }, msg, "Executed");
      return {
        status: "executed",
        intent: parsed.intent,
        intentLabel: parsed.displayText,
        responseText: msg,
        speechText: msg,
        requiresConfirmation: false,
        dataCards,
      };
    }

    case "get_tailoring_status": {
      const pending = store.tailoring.jobs.filter((j) => j.status !== "Delivered");
      const dataCards: VoiceDataCard[] = pending.slice(0, 5).map((j) => ({
        title: `${j.customerName} — ${j.type}`,
        subtitle: `${j.garmentDescription} · Tailor: ${j.tailorName}`,
        value: j.dueDate,
        badge: j.status,
        badgeTone: j.status === "Ready" ? "green" : "amber",
      }));

      const msg = `${pending.length} alteration/tailoring job(s) are currently active (${pending.filter((j) => j.status === "Ready").length} ready for pickup).`;
      logAudit(store, parsed.rawText, parsed.intent, { count: pending.length }, msg, "Executed");
      return {
        status: "executed",
        intent: parsed.intent,
        intentLabel: parsed.displayText,
        responseText: msg,
        speechText: msg,
        requiresConfirmation: false,
        dataCards,
      };
    }

    // WRITE INTENTS (Always return ConfirmationCardData first!)
    case "add_stock": {
      const qty = Math.max(1, Number(parsed.params.quantity ?? 10));
      const matches = matchVariants(
        store.products.list,
        parsed.params.productQuery as string | undefined,
        parsed.params.color as string | undefined,
        parsed.params.size as string | undefined
      );
      const target = matches[0];
      if (!target) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: parsed.displayText,
          responseText: "Could not find a matching product variant to restock.",
          speechText: "Product not found.",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      const conf: ConfirmationCardData = {
        id: `conf_${Date.now()}`,
        intent: "add_stock",
        actionLabel: "Add Stock",
        summary: `Add ${qty} pcs to ${target.product.name} (${target.variant.size}, ${target.variant.color})`,
        affectedItems: [
          {
            name: target.product.name,
            detail: `${target.variant.size} · ${target.variant.color} · ${target.variant.sku}`,
            quantity: qty,
          },
        ],
        changes: [
          {
            field: "Stock Quantity",
            before: `${target.variant.stockQty} pcs`,
            after: `${target.variant.stockQty + qty} pcs`,
          },
        ],
        payload: {
          productId: target.product.id,
          variantId: target.variant.id,
          qty,
          transcript: parsed.rawText,
        },
      };

      return {
        status: "pending_confirmation",
        intent: parsed.intent,
        intentLabel: parsed.displayText,
        responseText: "Please confirm adding this stock to inventory.",
        speechText: `Confirm adding ${qty} pieces to ${target.product.name}.`,
        requiresConfirmation: true,
        dataCards: [],
        confirmationData: conf,
      };
    }

    case "create_bill": {
      const qty = Math.max(1, Number(parsed.params.quantity ?? 1));
      const customerName = (parsed.params.customerName as string | undefined) || "Walk-in Customer";
      const matches = matchVariants(
        store.products.list,
        parsed.params.productQuery as string | undefined,
        parsed.params.color as string | undefined,
        parsed.params.size as string | undefined
      );
      const target = matches[0];
      if (!target) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: parsed.displayText,
          responseText: "Could not find a matching product to bill.",
          speechText: "Product not found.",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      const subtotal = target.variant.sellingPrice * qty;
      const gst = Math.round((subtotal * target.variant.gstPercent) / 100);
      const total = subtotal + gst;

      const conf: ConfirmationCardData = {
        id: `conf_${Date.now()}`,
        intent: "create_bill",
        actionLabel: "Create Bill",
        summary: `Generate bill for ${customerName}: ${qty}x ${target.product.name} (${target.variant.size})`,
        affectedItems: [
          {
            name: `${qty}x ${target.product.name}`,
            detail: `${target.variant.size} · ${target.variant.color}`,
            quantity: qty,
            amount: total,
          },
        ],
        changes: [
          {
            field: "Bill Total (incl. GST)",
            before: "—",
            after: formatINR(total),
          },
          {
            field: "Stock Impact",
            before: `${target.variant.stockQty} pcs`,
            after: `${Math.max(0, target.variant.stockQty - qty)} pcs`,
          },
        ],
        payload: {
          productId: target.product.id,
          variantId: target.variant.id,
          qty,
          customerName,
          transcript: parsed.rawText,
        },
      };

      return {
        status: "pending_confirmation",
        intent: parsed.intent,
        intentLabel: parsed.displayText,
        responseText: "Please confirm creating this bill.",
        speechText: `Confirm creating bill of ${formatINR(total)} for ${customerName}.`,
        requiresConfirmation: true,
        dataCards: [],
        confirmationData: conf,
      };
    }

    case "record_expense": {
      const amount = Math.max(1, Number(parsed.params.amount ?? 200));
      const category = (parsed.params.category as string | undefined) || "electricity";
      const description =
        (parsed.params.description as string | undefined) || `Shop ${category} expense`;

      const conf: ConfirmationCardData = {
        id: `conf_${Date.now()}`,
        intent: "record_expense",
        actionLabel: "Record Expense",
        summary: `Log ${formatINR(amount)} expense under "${category}"`,
        affectedItems: [
          {
            name: description,
            detail: `Category: ${category} · Cash`,
            amount,
          },
        ],
        changes: [
          {
            field: "Today's Expenses",
            before: formatINR(store.expenses.getDailyTotal()),
            after: formatINR(store.expenses.getDailyTotal() + amount),
          },
        ],
        payload: {
          amount,
          category,
          description,
          transcript: parsed.rawText,
        },
      };

      return {
        status: "pending_confirmation",
        intent: parsed.intent,
        intentLabel: parsed.displayText,
        responseText: "Please confirm recording this expense.",
        speechText: `Confirm recording ${formatINR(amount)} expense.`,
        requiresConfirmation: true,
        dataCards: [],
        confirmationData: conf,
      };
    }

    case "record_udhar_payment": {
      const amount = Math.max(1, Number(parsed.params.amount ?? 500));
      const customerQuery = ((parsed.params.customerName as string | undefined) ?? "").toLowerCase();
      const customer =
        store.customers.list.find(
          (c) => customerQuery && c.name.toLowerCase().includes(customerQuery)
        ) ?? store.customers.list.find((c) => c.udharBalance > 0);

      if (!customer) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: parsed.displayText,
          responseText: "No customer with pending Udhar found.",
          speechText: "Customer not found.",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      const conf: ConfirmationCardData = {
        id: `conf_${Date.now()}`,
        intent: "record_udhar_payment",
        actionLabel: "Record Udhar Payment",
        summary: `Record ${formatINR(amount)} payment from ${customer.name}`,
        affectedItems: [
          {
            name: customer.name,
            detail: customer.phone,
            amount,
          },
        ],
        changes: [
          {
            field: "Udhar Balance",
            before: formatINR(customer.udharBalance),
            after: formatINR(Math.max(0, customer.udharBalance - amount)),
          },
        ],
        payload: {
          customerId: customer.id,
          amount,
          transcript: parsed.rawText,
        },
      };

      return {
        status: "pending_confirmation",
        intent: parsed.intent,
        intentLabel: parsed.displayText,
        responseText: "Please confirm recording this Udhar payment.",
        speechText: `Confirm ${formatINR(amount)} payment from ${customer.name}.`,
        requiresConfirmation: true,
        dataCards: [],
        confirmationData: conf,
      };
    }

    case "create_purchase_order": {
      const lowItems = store.inventory.lowStockItems.slice(0, 5);
      const supplier = store.suppliers.list[0];
      const totalAmount = lowItems.reduce(
        (sum, item) => sum + item.variant.costPrice * Math.max(5, item.deficit + 5),
        0
      );

      const conf: ConfirmationCardData = {
        id: `conf_${Date.now()}`,
        intent: "create_purchase_order",
        actionLabel: "Create Purchase Order",
        summary: `Draft PO to ${supplier?.name ?? "Primary Supplier"} for ${lowItems.length} low-stock item(s)`,
        affectedItems: lowItems.map((i) => ({
          name: i.product.name,
          detail: `${i.variant.size} · ${i.variant.color}`,
          quantity: Math.max(5, i.deficit + 5),
          amount: i.variant.costPrice * Math.max(5, i.deficit + 5),
        })),
        changes: [
          {
            field: "PO Estimated Total",
            before: "—",
            after: formatINR(totalAmount),
          },
        ],
        payload: {
          supplierId: supplier?.id ?? "",
          totalAmount,
          transcript: parsed.rawText,
        },
      };

      return {
        status: "pending_confirmation",
        intent: parsed.intent,
        intentLabel: parsed.displayText,
        responseText: "Please confirm drafting this Purchase Order.",
        speechText: `Confirm creating purchase order for ${lowItems.length} items.`,
        requiresConfirmation: true,
        dataCards: [],
        confirmationData: conf,
      };
    }

    default: {
      const msg =
        "I can help check stock, today's sales, best sellers, low-stock items, pending Udhar, tailoring jobs, or draft bills, stock updates, and expenses.";
      return {
        status: "executed",
        intent: parsed.intent,
        intentLabel: parsed.displayText,
        responseText: msg,
        speechText: msg,
        requiresConfirmation: false,
        dataCards: [],
      };
    }
  }
}

export function confirmVoiceAction(
  confirmation: ConfirmationCardData,
  _transcriptOrLang?: string | VoiceLanguage,
  languageOrSource: VoiceLanguage | "voice" | "text" | "api" = "en-IN",
  _source?: "voice" | "text" | "api",
  overrideStore?: NyeeStoreState
): VoiceExecutionResult {
  const language: VoiceLanguage =
    languageOrSource === "te-IN" || _transcriptOrLang === "te-IN" ? "te-IN" : "en-IN";
  const store = overrideStore ?? useNyeeStore.getState();
  const payload = confirmation.payload;
  const transcript = String(payload.transcript ?? confirmation.summary);

  switch (confirmation.intent) {
    case "add_stock": {
      const productId = String(payload.productId);
      const variantId = String(payload.variantId);
      const qty = Number(payload.qty);
      store.inventory.updateStock(productId, variantId, qty);
      const msg =
        language === "te-IN"
          ? `స్టాక్‌లో ${qty} పీసులు విజయవంతంగా చేర్చాము.`
          : `Added ${qty} pcs to stock successfully.`;
      logAudit(store, transcript, confirmation.intent, { qty }, msg, "Confirmed");
      return {
        status: "confirmed",
        intent: confirmation.intent,
        intentLabel: confirmation.actionLabel,
        responseText: msg,
        speechText: msg,
        requiresConfirmation: false,
        dataCards: [],
      };
    }

    case "create_bill": {
      const productId = String(payload.productId);
      const variantId = String(payload.variantId);
      const qty = Number(payload.qty);
      const customerName = String(payload.customerName ?? "Walk-in Customer");
      const product = store.products.list.find((p) => p.id === productId);
      const variant = product?.variants.find((v) => v.id === variantId);
      if (!product || !variant) {
        return {
          status: "error",
          intent: confirmation.intent,
          intentLabel: confirmation.actionLabel,
          responseText: "Product variant no longer available.",
          speechText: "Variant unavailable.",
          requiresConfirmation: false,
          dataCards: [],
        };
      }
      const taxable = variant.sellingPrice * qty;
      const cgst = Math.round(((taxable * variant.gstPercent) / 200) * 100) / 100;
      const sgst = cgst;
      const sale = store.sales.createSale({
        customerName,
        paymentMethod: "Cash",
        items: [
          {
            product_id: product.id,
            variant_id: variant.id,
            productName: product.name,
            variantLabel: `${variant.size} / ${variant.color}`,
            sku: variant.sku,
            qty,
            unitPrice: variant.sellingPrice,
            mrp: variant.mrp,
            discountPercent: 0,
            discountAmount: 0,
            taxableAmount: taxable,
            gstPercent: variant.gstPercent,
            cgst,
            sgst,
            lineTotal: taxable + cgst + sgst,
          },
        ],
      });
      const msg = `Bill ${sale.invoiceNumber} created for ${customerName} (${formatINR(sale.grandTotal)}).`;
      logAudit(store, transcript, confirmation.intent, { invoice: sale.invoiceNumber }, msg, "Confirmed");
      return {
        status: "confirmed",
        intent: confirmation.intent,
        intentLabel: confirmation.actionLabel,
        responseText: msg,
        speechText: msg,
        requiresConfirmation: false,
        dataCards: [
          {
            title: sale.invoiceNumber,
            subtitle: customerName,
            value: formatINR(sale.grandTotal),
            badge: "Paid",
            badgeTone: "green",
          },
        ],
      };
    }

    case "record_expense": {
      const amount = Number(payload.amount);
      const rawCategory = String(payload.category ?? "chai");
      const allowedCategories = ["chai", "electricity", "staff advance", "transport", "tailoring"] as const;
      const category = (allowedCategories.find((c) => c === rawCategory) ?? "electricity") as
        | "chai"
        | "electricity"
        | "staff advance"
        | "transport"
        | "tailoring";
      const description = String(payload.description ?? "Shop expense");

      store.expenses.addExpense({
        category,
        amount,
        description,
        paymentMode: "Cash",
        recordedBy: store.auth.currentUser?.name ?? "Owner",
        date: new Date().toISOString().split("T")[0],
      });
      const msg = `Recorded ${formatINR(amount)} expense for ${description}.`;
      logAudit(store, transcript, confirmation.intent, { amount }, msg, "Confirmed");
      return {
        status: "confirmed",
        intent: confirmation.intent,
        intentLabel: confirmation.actionLabel,
        responseText: msg,
        speechText: msg,
        requiresConfirmation: false,
        dataCards: [],
      };
    }

    case "record_udhar_payment": {
      const customerId = String(payload.customerId);
      const amount = Number(payload.amount);
      store.customers.recordUdharPayment(customerId, amount, "Cash", "Recorded via NYEE Voice");
      const msg = `Recorded ${formatINR(amount)} Udhar payment successfully.`;
      logAudit(store, transcript, confirmation.intent, { amount }, msg, "Confirmed");
      return {
        status: "confirmed",
        intent: confirmation.intent,
        intentLabel: confirmation.actionLabel,
        responseText: msg,
        speechText: msg,
        requiresConfirmation: false,
        dataCards: [],
      };
    }

    case "create_purchase_order": {
      const supplier = store.suppliers.list[0];
      const lowItems = store.inventory.lowStockItems.slice(0, 5);
      const totalAmount = lowItems.reduce(
        (sum, item) => sum + item.variant.costPrice * Math.max(5, item.deficit + 5),
        0
      );
      if (supplier) {
        store.suppliers.addPurchase({
          supplier_id: supplier.id,
          supplierName: supplier.name,
          invoiceNumber: `PO-${Date.now().toString(36).toUpperCase()}`,
          invoiceDate: new Date().toISOString().split("T")[0],
          items: lowItems.map((i, idx) => ({
            id: `pi_${Date.now()}_${idx}`,
            shop_id: store.auth.currentShop.shop_id,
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
          subtotal: totalAmount,
          totalGst: 0,
          totalAmount,
          paidAmount: 0,
          paymentStatus: "Unpaid",
          notes: "Generated via NYEE Voice Assistant",
        });
      }
      const msg = `Purchase Order drafted for ${lowItems.length} low-stock items (${formatINR(totalAmount)}).`;
      logAudit(store, transcript, confirmation.intent, { totalAmount }, msg, "Confirmed");
      return {
        status: "confirmed",
        intent: confirmation.intent,
        intentLabel: confirmation.actionLabel,
        responseText: msg,
        speechText: msg,
        requiresConfirmation: false,
        dataCards: [],
      };
    }

    default:
      return {
        status: "error",
        intent: confirmation.intent,
        intentLabel: confirmation.actionLabel,
        responseText: "Unsupported action.",
        speechText: "Unsupported action.",
        requiresConfirmation: false,
        dataCards: [],
      };
  }
}

export function cancelVoiceAction(
  confirmation: ConfirmationCardData,
  _transcriptOrLang?: string | VoiceLanguage,
  languageOrSource: VoiceLanguage | "voice" | "text" | "api" = "en-IN",
  _source?: "voice" | "text" | "api",
  overrideStore?: NyeeStoreState
): VoiceExecutionResult {
  const language: VoiceLanguage =
    languageOrSource === "te-IN" || _transcriptOrLang === "te-IN" ? "te-IN" : "en-IN";
  const store = overrideStore ?? useNyeeStore.getState();
  const msg =
    language === "te-IN"
      ? "ఈ చర్య రద్దు చేయబడింది."
      : `${confirmation.actionLabel} cancelled. No changes were made.`;

  logAudit(
    store,
    String(confirmation.payload.transcript ?? confirmation.summary),
    confirmation.intent,
    {},
    msg,
    "Cancelled"
  );

  return {
    status: "cancelled",
    intent: confirmation.intent,
    intentLabel: confirmation.actionLabel,
    responseText: msg,
    speechText: msg,
    requiresConfirmation: false,
    dataCards: [],
  };
}
