import {
  useNyeeStore,
  type NyeeStoreState,
  type VoiceDataCard,
  type VoiceLanguage,
} from "@/lib/store";
import {
  dbAdjustStockAtomic,
  dbCreateSaleAtomic,
  dbInsertExpense,
  dbRecordUdharPaymentAtomic,
} from "@/lib/supabase/sync";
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

export interface UndoActionData {
  id: string;
  intent: VoiceIntentType;
  label: string;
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
  undoData?: UndoActionData;
}

interface FlatVariant {
  product: Product;
  variant: ProductVariant;
}

let lastWriteSignature = "";
let lastWriteTimestamp = 0;
const DUPLICATE_WINDOW_MS = 8000;

function isDuplicateWrite(signature: string): boolean {
  const now = Date.now();
  if (signature === lastWriteSignature && now - lastWriteTimestamp < DUPLICATE_WINDOW_MS) {
    return true;
  }
  lastWriteSignature = signature;
  lastWriteTimestamp = now;
  return false;
}

function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

function getAllFlatVariants(products: Product[]): FlatVariant[] {
  return products
    .filter((p) => p.isActive)
    .flatMap((product) => product.variants.map((variant) => ({ product, variant })));
}

function matchVariantsStrict(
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

  if (queryTokens.length === 0 && !color && !size) {
    return [];
  }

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

  if (scored.length === 0) return [];
  const topScore = scored[0].score;
  return scored.filter((s) => s.score >= Math.max(3, topScore - 1)).map((s) => s.item);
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
  const autoExecute = store.voiceAutoExecute;

  switch (parsed.intent) {
    case "get_stock": {
      const matches = matchVariantsStrict(
        store.products.list,
        parsed.params.productQuery as string | undefined,
        parsed.params.color as string | undefined,
        parsed.params.size as string | undefined
      );
      const listToShow = matches.length > 0 ? matches : getAllFlatVariants(store.products.list).slice(0, 4);

      if (listToShow.length === 0) {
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

      const totalQty = listToShow.reduce((sum, m) => sum + m.variant.stockQty, 0);
      const dataCards: VoiceDataCard[] = listToShow.slice(0, 4).map(({ product, variant }) => ({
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

      const first = listToShow[0];
      const msg =
        language === "te-IN"
          ? `${first.product.name} (${first.variant.size}) మొత్తం ${totalQty} పీసులు స్టాక్‌లో ఉన్నాయి.`
          : `Found ${totalQty} pcs across ${listToShow.length} matching variant(s). Top match: ${first.product.name} (${first.variant.color}, ${first.variant.size}) has ${first.variant.stockQty} pcs.`;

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

      const msg = `There are ${lowItems.length} variant(s) at or below reorder threshold.`;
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

    case "get_tomorrow_plan": {
      const lowItems = store.inventory.lowStockItems;
      const pendingJobs = store.tailoring.jobs.filter((j) => j.status === "Pending");
      const udharDue = store.customers.list
        .filter((c) => c.udharBalance > 0)
        .sort((a, b) => b.udharBalance - a.udharBalance);
      const topSale = store.sales.history[0];

      const dataCards: VoiceDataCard[] = [
        {
          title: "1. Morning Restock Priority",
          subtitle: lowItems[0]
            ? `${lowItems[0].product.name} (${lowItems[0].variant.size}) + ${Math.max(0, lowItems.length - 1)} more`
            : "All inventory above threshold",
          value: `${lowItems.length} SKU(s)`,
          badge: lowItems.length > 0 ? "Action" : "OK",
          badgeTone: lowItems.length > 0 ? "amber" : "green",
        },
        {
          title: "2. Tailoring & Alteration Prep",
          subtitle: pendingJobs[0]
            ? `${pendingJobs[0].customerName} (${pendingJobs[0].type})`
            : "No pending alterations",
          value: `${pendingJobs.length} job(s)`,
          badge: "Schedule",
          badgeTone: "blue",
        },
        {
          title: "3. Udhar Follow-ups",
          subtitle: udharDue[0]
            ? `Top due: ${udharDue[0].name} (${formatINR(udharDue[0].udharBalance)})`
            : "No pending dues",
          value: `${udharDue.length} customer(s)`,
          badge: udharDue.length > 0 ? "Collect" : "Clear",
          badgeTone: udharDue.length > 0 ? "rose" : "green",
        },
      ];

      const msg = `Tomorrow's plan for ${store.auth.currentShop.name}: Restock ${lowItems.length} low-stock SKU(s), coordinate ${pendingJobs.length} pending tailoring job(s), and follow up with ${udharDue.length} Udhar customer(s).${topSale ? ` Recent demand led by ${topSale.items[0]?.productName ?? "popular items"}.` : ""}`;
      logAudit(store, parsed.rawText, parsed.intent, {}, msg, "Executed");
      return {
        status: "executed",
        intent: parsed.intent,
        intentLabel: "Tomorrow's Prep Plan",
        responseText: msg,
        speechText: msg,
        requiresConfirmation: false,
        dataCards,
      };
    }

    // WRITE INTENTS — Auto-execute when clear & validated (or return ConfirmationCard if manual mode)
    case "add_stock": {
      const qty = Number(parsed.params.quantity ?? 0);
      const productQuery = (parsed.params.productQuery as string | undefined)?.trim();

      if (!productQuery) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: parsed.displayText,
          responseText: "Which product would you like to add stock to?",
          speechText: "Which product should I restock?",
          requiresConfirmation: false,
          dataCards: [],
        };
      }
      if (!qty || qty <= 0) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: parsed.displayText,
          responseText: `How many units of "${productQuery}" should I add?`,
          speechText: "How many units should I add?",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      const matches = matchVariantsStrict(
        store.products.list,
        productQuery,
        parsed.params.color as string | undefined,
        parsed.params.size as string | undefined
      );

      if (matches.length === 0) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: parsed.displayText,
          responseText: `No product matched "${productQuery}". Please check the product name.`,
          speechText: "Product not found.",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      const distinctProductIds = new Set(matches.map((m) => m.product.id));
      if (distinctProductIds.size > 1 && !(parsed.params.size || parsed.params.color)) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: "Clarify Product",
          responseText: `Multiple products matched "${productQuery}". Which one do you mean?`,
          speechText: "Multiple products matched. Please specify which one.",
          requiresConfirmation: false,
          dataCards: matches.slice(0, 4).map((m) => ({
            title: m.product.name,
            subtitle: `${m.variant.size} · ${m.variant.color}`,
            value: `${m.variant.stockQty} pcs`,
            badge: m.variant.sku,
            badgeTone: "blue",
          })),
        };
      }

      const target = matches[0];
      const sig = `add_stock:${target.variant.id}:${qty}`;
      if (isDuplicateWrite(sig)) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: "Duplicate Prevented",
          responseText: "This stock update was just executed. Skipped duplicate command.",
          speechText: "Duplicate command prevented.",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      if (autoExecute) {
        const before = target.variant.stockQty;
        store.inventory.updateStock(target.product.id, target.variant.id, qty);
        const msg =
          language === "te-IN"
            ? `${target.product.name} (${target.variant.size}) స్టాక్‌కు ${qty} పీసులు చేర్చాము. కొత్త స్టాక్: ${before + qty}.`
            : `Added ${qty} pcs to ${target.product.name} (${target.variant.size}, ${target.variant.color}). Stock: ${before} → ${before + qty} pcs.`;
        logAudit(store, parsed.rawText, parsed.intent, { qty, sku: target.variant.sku }, msg, "Executed");
        return {
          status: "executed",
          intent: parsed.intent,
          intentLabel: "Stock Updated",
          responseText: msg,
          speechText: msg,
          requiresConfirmation: false,
          dataCards: [
            {
              title: target.product.name,
              subtitle: `${target.variant.size} · ${target.variant.color}`,
              value: `${before + qty} pcs`,
              badge: `+${qty} added`,
              badgeTone: "green",
            },
          ],
          undoData: {
            id: `undo_${Date.now()}`,
            intent: "add_stock",
            label: `Undo +${qty} stock`,
            payload: { productId: target.product.id, variantId: target.variant.id, qty },
          },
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
      const productQuery = (parsed.params.productQuery as string | undefined)?.trim();

      if (!productQuery) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: parsed.displayText,
          responseText: "Which product should I add to the bill?",
          speechText: "Which product should I bill?",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      const matches = matchVariantsStrict(
        store.products.list,
        productQuery,
        parsed.params.color as string | undefined,
        parsed.params.size as string | undefined
      );
      const target = matches[0];
      if (!target) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: parsed.displayText,
          responseText: `Could not find "${productQuery}" in inventory.`,
          speechText: "Product not found.",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      if (target.variant.stockQty < qty) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: "Insufficient Stock",
          responseText: `Only ${target.variant.stockQty} pcs of ${target.product.name} (${target.variant.size}) available in stock.`,
          speechText: `Only ${target.variant.stockQty} pieces available.`,
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      const sig = `create_bill:${target.variant.id}:${qty}:${customerName}`;
      if (isDuplicateWrite(sig)) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: "Duplicate Prevented",
          responseText: "This bill was just created. Skipped duplicate command.",
          speechText: "Duplicate bill prevented.",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      const taxable = target.variant.sellingPrice * qty;
      const cgst = Math.round(((taxable * target.variant.gstPercent) / 200) * 100) / 100;
      const sgst = cgst;
      const total = Math.round(taxable + cgst + sgst);

      if (autoExecute) {
        const sale = store.sales.createSale({
          customerName,
          paymentMethod: "Cash",
          items: [
            {
              product_id: target.product.id,
              variant_id: target.variant.id,
              productName: target.product.name,
              variantLabel: `${target.variant.size} / ${target.variant.color}`,
              sku: target.variant.sku,
              qty,
              unitPrice: target.variant.sellingPrice,
              mrp: target.variant.mrp,
              discountPercent: 0,
              discountAmount: 0,
              taxableAmount: taxable,
              gstPercent: target.variant.gstPercent,
              cgst,
              sgst,
              lineTotal: taxable + cgst + sgst,
            },
          ],
        });
        const msg = `Bill ${sale.invoiceNumber} created for ${customerName}: ${qty}x ${target.product.name} (${formatINR(sale.grandTotal)}).`;
        logAudit(store, parsed.rawText, parsed.intent, { invoice: sale.invoiceNumber }, msg, "Executed");
        return {
          status: "executed",
          intent: parsed.intent,
          intentLabel: "Bill Created",
          responseText: msg,
          speechText: msg,
          requiresConfirmation: false,
          dataCards: [
            {
              title: sale.invoiceNumber,
              subtitle: `${customerName} · ${qty}x ${target.product.name}`,
              value: formatINR(sale.grandTotal),
              badge: "Paid",
              badgeTone: "green",
            },
          ],
          undoData: {
            id: `undo_${Date.now()}`,
            intent: "create_bill",
            label: "Restock billed item",
            payload: { productId: target.product.id, variantId: target.variant.id, qty },
          },
        };
      }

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
      const amount = Number(parsed.params.amount ?? 0);
      if (!amount || amount <= 0) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: parsed.displayText,
          responseText: "What is the expense amount in rupees?",
          speechText: "Please specify the expense amount.",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      const rawCategory = String(parsed.params.category ?? "electricity");
      const allowedCategories = ["chai", "electricity", "staff advance", "transport", "tailoring"] as const;
      const category = (allowedCategories.find((c) => c === rawCategory) ?? "electricity") as
        | "chai"
        | "electricity"
        | "staff advance"
        | "transport"
        | "tailoring";
      const description =
        (parsed.params.description as string | undefined) || `Shop ${category} expense`;

      const sig = `record_expense:${category}:${amount}`;
      if (isDuplicateWrite(sig)) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: "Duplicate Prevented",
          responseText: "This expense was just recorded. Skipped duplicate command.",
          speechText: "Duplicate expense prevented.",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      if (autoExecute) {
        store.expenses.addExpense({
          category,
          amount,
          description,
          paymentMode: "Cash",
          recordedBy: store.auth.currentUser?.name ?? "Owner",
          date: new Date().toISOString().split("T")[0],
        });
        const msg =
          language === "te-IN"
            ? `${formatINR(amount)} (${category}) ఖర్చు నమోదు చేయబడింది.`
            : `Recorded ${formatINR(amount)} expense for ${description}.`;
        logAudit(store, parsed.rawText, parsed.intent, { amount, category }, msg, "Executed");
        return {
          status: "executed",
          intent: parsed.intent,
          intentLabel: "Expense Recorded",
          responseText: msg,
          speechText: msg,
          requiresConfirmation: false,
          dataCards: [
            {
              title: description,
              subtitle: `Category: ${category} · Cash`,
              value: formatINR(amount),
              badge: "Recorded",
              badgeTone: "amber",
            },
          ],
        };
      }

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
      const amount = Number(parsed.params.amount ?? 0);
      if (!amount || amount <= 0) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: parsed.displayText,
          responseText: "How much Udhar payment did the customer make?",
          speechText: "Please specify the payment amount.",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      const customerQuery = ((parsed.params.customerName as string | undefined) ?? "").toLowerCase();
      if (!customerQuery) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: parsed.displayText,
          responseText: "Which customer made this Udhar payment?",
          speechText: "Which customer paid?",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      const customer = store.customers.list.find((c) =>
        c.name.toLowerCase().includes(customerQuery)
      );

      if (!customer) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: parsed.displayText,
          responseText: `No customer matched "${parsed.params.customerName}".`,
          speechText: "Customer not found.",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      const sig = `udhar_pay:${customer.id}:${amount}`;
      if (isDuplicateWrite(sig)) {
        return {
          status: "error",
          intent: parsed.intent,
          intentLabel: "Duplicate Prevented",
          responseText: "This Udhar payment was just recorded. Skipped duplicate command.",
          speechText: "Duplicate payment prevented.",
          requiresConfirmation: false,
          dataCards: [],
        };
      }

      if (autoExecute) {
        const before = customer.udharBalance;
        store.customers.recordUdharPayment(customer.id, amount, "Cash", "Recorded via NYEE Voice");
        const after = Math.max(0, before - amount);
        const msg = `Recorded ${formatINR(amount)} Udhar payment from ${customer.name}. Remaining balance: ${formatINR(after)}.`;
        logAudit(store, parsed.rawText, parsed.intent, { amount, customer: customer.name }, msg, "Executed");
        return {
          status: "executed",
          intent: parsed.intent,
          intentLabel: "Udhar Payment Recorded",
          responseText: msg,
          speechText: msg,
          requiresConfirmation: false,
          dataCards: [
            {
              title: customer.name,
              subtitle: `Paid ${formatINR(amount)}`,
              value: formatINR(after),
              badge: after === 0 ? "Settled" : "Balance",
              badgeTone: after === 0 ? "green" : "blue",
            },
          ],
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

      if (autoExecute && supplier && lowItems.length > 0) {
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
        const msg = `Purchase Order created with ${supplier.name} for ${lowItems.length} low-stock item(s) (${formatINR(totalAmount)}).`;
        logAudit(store, parsed.rawText, parsed.intent, { totalAmount }, msg, "Executed");
        return {
          status: "executed",
          intent: parsed.intent,
          intentLabel: "PO Created",
          responseText: msg,
          speechText: msg,
          requiresConfirmation: false,
          dataCards: lowItems.map((i) => ({
            title: i.product.name,
            subtitle: `${i.variant.size} · ${i.variant.color}`,
            value: `+${Math.max(5, i.deficit + 5)} pcs`,
            badge: "Ordered",
            badgeTone: "blue",
          })),
        };
      }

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
        "I can help check stock, today's sales, tomorrow's prep plan, low-stock items, pending Udhar, or automatically add stock, record expenses, and create bills.";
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

export function undoVoiceAction(
  undoData: UndoActionData,
  overrideStore?: NyeeStoreState
): string {
  const store = overrideStore ?? useNyeeStore.getState();
  const { payload } = undoData;
  if (undoData.intent === "add_stock") {
    store.inventory.updateStock(
      String(payload.productId),
      String(payload.variantId),
      -Number(payload.qty)
    );
    return `Reversed +${payload.qty} stock update.`;
  }
  if (undoData.intent === "create_bill") {
    store.inventory.updateStock(
      String(payload.productId),
      String(payload.variantId),
      Number(payload.qty)
    );
    return `Restocked ${payload.qty} billed unit(s).`;
  }
  return "Action reversed.";
}

export async function undoVoiceActionAsync(
  undoData: UndoActionData,
  overrideStore?: NyeeStoreState
): Promise<string> {
  const store = overrideStore ?? useNyeeStore.getState();
  const { payload } = undoData;
  if (store.dataSource === "supabase") {
    if (undoData.intent === "add_stock") {
      await dbAdjustStockAtomic(String(payload.variantId), -Number(payload.qty));
      store.inventory.updateStock(
        String(payload.productId),
        String(payload.variantId),
        -Number(payload.qty),
        true
      );
      return `Database confirmed: reversed +${payload.qty} stock update.`;
    }
    return "Financial bill undo requires a formal return/credit note in Billing.";
  }
  return undoVoiceAction(undoData, store);
}

export async function executeVoiceIntentAsync(
  parsed: ParsedVoiceIntent,
  language: VoiceLanguage = "en-IN",
  source: "voice" | "text" | "api" = "voice",
  overrideStore?: NyeeStoreState
): Promise<VoiceExecutionResult> {
  const store = overrideStore ?? useNyeeStore.getState();

  // When Supabase is active and auto-execute is enabled, verify DB write BEFORE
  // mutating UI state or announcing success.
  if (store.dataSource === "supabase" && store.voiceAutoExecute) {
    try {
      if (parsed.intent === "add_stock") {
        const qty = Number(parsed.params.quantity ?? 0);
        const productQuery = (parsed.params.productQuery as string | undefined)?.trim();
        if (productQuery && qty > 0) {
          const matches = matchVariantsStrict(
            store.products.list,
            productQuery,
            parsed.params.color as string | undefined,
            parsed.params.size as string | undefined
          );
          if (matches.length === 1 || (matches.length > 0 && (parsed.params.size || parsed.params.color))) {
            const target = matches[0];
            await dbAdjustStockAtomic(target.variant.id, qty);
          }
        }
      } else if (parsed.intent === "record_expense") {
        const amount = Number(parsed.params.amount ?? 0);
        if (amount > 0) {
          const category = (parsed.params.category as "chai" | "electricity" | "staff advance" | "transport" | "tailoring" | undefined) ?? "electricity";
          const description = (parsed.params.description as string | undefined) || `Shop ${category} expense`;
          await dbInsertExpense({
            shopId: store.auth.currentShop.id,
            category,
            description,
            amount,
            paymentMode: "Cash",
            userId: store.auth.currentUser?.id,
          });
        }
      } else if (parsed.intent === "record_udhar_payment") {
        const amount = Number(parsed.params.amount ?? 0);
        const q = ((parsed.params.customerName as string | undefined) ?? "").toLowerCase();
        const customer = q ? store.customers.list.find((c) => c.name.toLowerCase().includes(q)) : undefined;
        if (customer && amount > 0) {
          await dbRecordUdharPaymentAtomic(customer.id, amount, "Recorded via NYEE Voice");
        }
      } else if (parsed.intent === "create_bill") {
        const qty = Math.max(1, Number(parsed.params.quantity ?? 1));
        const productQuery = (parsed.params.productQuery as string | undefined)?.trim();
        if (productQuery) {
          const matches = matchVariantsStrict(
            store.products.list,
            productQuery,
            parsed.params.color as string | undefined,
            parsed.params.size as string | undefined
          );
          const target = matches[0];
          if (target && target.variant.stockQty >= qty) {
            const taxable = target.variant.sellingPrice * qty;
            const cgst = Math.round(((taxable * target.variant.gstPercent) / 200) * 100) / 100;
            await dbCreateSaleAtomic({
              invoiceNumber: `INV-${Date.now().toString(36).toUpperCase()}`,
              paymentMode: "Cash",
              items: [
                {
                  variant_id: target.variant.id,
                  product_name: target.product.name,
                  variant_info: `${target.variant.size} / ${target.variant.color}`,
                  quantity: qty,
                  unit_price: target.variant.sellingPrice,
                  discount_percent: 0,
                  gst_percent: target.variant.gstPercent,
                  cgst_amount: cgst,
                  sgst_amount: cgst,
                  line_total: taxable + cgst * 2,
                },
              ],
              idempotencyKey: `voice_${Date.now()}`,
            });
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Database rejected the operation.";
      return {
        status: "error",
        intent: parsed.intent,
        intentLabel: "Database Error",
        responseText: msg,
        speechText: "Could not complete operation. " + msg,
        requiresConfirmation: false,
        dataCards: [],
      };
    }
  }

  return executeVoiceIntent(parsed, language, source, store);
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
