export type VoiceIntentType =
  | "get_stock"
  | "add_stock"
  | "get_daily_sales"
  | "get_best_sellers"
  | "get_low_stock"
  | "create_bill"
  | "get_pending_udhar"
  | "record_expense"
  | "get_tailoring_status"
  | "record_udhar_payment"
  | "create_purchase_order"
  | "get_tomorrow_plan"
  | "unknown";

export interface ParsedVoiceParams {
  productQuery?: string;
  color?: string;
  size?: string;
  quantity?: number;
  amount?: number;
  customerName?: string;
  supplierName?: string;
  category?: string;
  description?: string;
  limit?: number;
  timeframe?: "today" | "month" | "week";
  paymentMode?: "cash" | "upi" | "card" | "udhar";
}

export interface ParsedVoiceIntent {
  intent: VoiceIntentType;
  label: string;
  confidence: number;
  params: ParsedVoiceParams;
  requiresConfirmation: boolean;
  displayText: string;
  rawText: string;
}

const COLORS = [
  "peacock blue",
  "blue",
  "red",
  "crimson",
  "white",
  "black",
  "green",
  "pink",
  "gold",
  "indigo",
  "maroon",
  "beige",
  "navy",
  "yellow",
  "orange",
  "purple",
];

const SIZES = ["xxl", "xl", "xs", "free size", "m", "l", "s", "30", "32", "34", "36", "38", "40"];

const STOP_WORDS = new Set([
  "how",
  "many",
  "much",
  "are",
  "is",
  "there",
  "left",
  "in",
  "the",
  "of",
  "for",
  "to",
  "from",
  "and",
  "a",
  "an",
  "add",
  "stock",
  "check",
  "show",
  "me",
  "pieces",
  "piece",
  "pcs",
  "size",
  "create",
  "make",
  "generate",
  "bill",
  "invoice",
  "entha",
  "undi",
  "unnayi",
  "unnaayi",
  "cheyyi",
  "cheyandi",
  "chupinchu",
  "pettu",
  "ki",
  "lo",
  "please",
  "today",
  "eeroju",
  "eroju",
]);

function normalizeText(input: string): string {
  return input
    .trim()
    .replace(/[₹,]/g, " ")
    .replace(/\s+/g, " ");
}

function extractCurrencyAmount(raw: string): number | undefined {
  const rupeeRegex =
    /(?:₹|rs\.?|inr|rupees|rupayalu)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:₹|rs\.?|inr|rupees|rupayalu)/i;
  const match = raw.match(rupeeRegex);
  if (match) {
    const val = Number(match[1] ?? match[2]);
    if (Number.isFinite(val) && val > 0) return val;
  }
  return undefined;
}

function extractFirstNumber(text: string): number | undefined {
  const match = text.match(/\b(\d+)\b/);
  if (!match) return undefined;
  const val = Number(match[1]);
  return Number.isFinite(val) && val > 0 ? val : undefined;
}

function extractColor(lower: string): string | undefined {
  for (const color of COLORS) {
    const regex = new RegExp(`\\b${color}\\b`, "i");
    if (regex.test(lower)) {
      return color
        .split(" ")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
    }
  }
  return undefined;
}

function extractSize(lower: string): string | undefined {
  const explicitSize = lower.match(/\bsize\s+(xs|s|m|l|xl|xxl|30|32|34|36|38|40)\b/i);
  if (explicitSize?.[1]) return explicitSize[1].toUpperCase();

  for (const size of SIZES) {
    if (size === "free size" && lower.includes("free size")) return "Free Size";
    const regex = new RegExp(`\\b${size}\\b`, "i");
    if (regex.test(lower)) {
      // Avoid matching single-letter 'm' or 's' if it's part of currency/other word, already word-bound
      return size.toUpperCase();
    }
  }
  return undefined;
}

function extractCustomerName(raw: string): string | undefined {
  // English: "for Ramesh", "from Ramesh", "to Ramesh"
  const enMatch = raw.match(
    /\b(?:for|from|customer)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/
  );
  if (enMatch?.[1]) {
    const candidate = enMatch[1].trim();
    if (!/^(Shop|Store|Low|Surat|Electricity|Size)$/i.test(candidate)) {
      return candidate;
    }
  }

  // Fallback case-insensitive "from <name>" / "for <name>"
  const looseMatch = raw.match(
    /\b(?:from|for)\s+([a-zA-Z]{3,}(?:\s+[a-zA-Z]{2,})?)(?:\s|$)/i
  );
  if (looseMatch?.[1]) {
    const candidate = looseMatch[1].trim();
    if (
      !/^(shop|store|low|stock|surat|electricity|today|eeroju|cotton|raymond|uppada|size)$/i.test(
        candidate
      )
    ) {
      return candidate.charAt(0).toUpperCase() + candidate.slice(1);
    }
  }

  // Tenglish: "Ramesh ki", "Ramesh nunchi", "Ramesh daggara"
  const teMatch = raw.match(/\b([a-zA-Z]{3,})\s+(?:ki|nunchi|numchi|daggara)\b/i);
  if (teMatch?.[1]) {
    const candidate = teMatch[1].trim();
    if (!STOP_WORDS.has(candidate.toLowerCase())) {
      return candidate.charAt(0).toUpperCase() + candidate.slice(1);
    }
  }

  return undefined;
}

function extractSupplierName(raw: string): string | undefined {
  const fromMatch = raw.match(
    /\b(?:from|to|supplier)\s+([a-zA-Z]+(?:\s+[a-zA-Z]+)?)/i
  );
  if (fromMatch?.[1]) {
    const cleaned = fromMatch[1].replace(/\bsupplier\b/i, "").trim();
    if (cleaned) return cleaned;
  }
  if (/\bsurat\b/i.test(raw)) return "Surat Textile Hub";
  if (/\bdharmavaram\b/i.test(raw)) return "Dharmavaram Handlooms";
  if (/\bmumbai\b/i.test(raw)) return "Raymond Wholesale Depot";
  return undefined;
}

function extractProductQuery(raw: string, color?: string, size?: string, customerName?: string): string {
  let cleaned = normalizeText(raw).toLowerCase();
  if (customerName) {
    cleaned = cleaned.replace(new RegExp(`\\b(for|from|to)?\\s*${customerName.toLowerCase()}\\b`, "g"), " ");
  }
  if (size) {
    cleaned = cleaned.replace(new RegExp(`\\b(size\\s+)?${size.toLowerCase()}\\b`, "g"), " ");
  }
  cleaned = cleaned.replace(/\b\d+\b/g, " ");

  const tokens = cleaned
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ""))
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));

  // Keep color token if it helps match product (e.g. "blue" in "Raymond Blue Shirt")
  if (tokens.length === 0 && color) return color;
  return tokens.join(" ").trim();
}

function inferExpenseCategory(lower: string): string {
  if (/electric|current|power|bijli|bill/.test(lower)) return "Electricity";
  if (/tea|coffee|snack|lunch|food|tiffin/.test(lower)) return "Refreshments";
  if (/bag|pack|cover|box|ribbon/.test(lower)) return "Packaging";
  if (/rent|lease|shop rent/.test(lower)) return "Rent";
  if (/transport|auto|courier|delivery|petrol|fuel/.test(lower)) return "Transport";
  if (/repair|clean|maint|tailor|iron/.test(lower)) return "Maintenance";
  return "Shop Expense";
}

function extractExpenseDescription(raw: string): string {
  const forMatch = raw.match(/\b(?:for|on|kosam)\s+(.+)$/i);
  if (forMatch?.[1]) {
    const desc = forMatch[1].trim();
    return desc.charAt(0).toUpperCase() + desc.slice(1);
  }
  return raw.trim();
}

export function parseVoiceIntent(rawText: string): ParsedVoiceIntent {
  const trimmed = rawText.trim();
  const normalized = normalizeText(trimmed);
  const lower = normalized.toLowerCase();

  if (!trimmed) {
    return {
      intent: "unknown",
      label: "Unrecognized",
      confidence: 0,
      params: {},
      requiresConfirmation: false,
      displayText: "Please speak or type a command.",
      rawText,
    };
  }

  const amount = extractCurrencyAmount(trimmed);
  const color = extractColor(lower);
  const size = extractSize(lower);
  const customerName = extractCustomerName(trimmed);

  // 1. Create Purchase Order (check BEFORE get_low_stock because phrase includes "low stock")
  if (
    /(purchase order|\bpo\b|order\s+(?:stock|items|for)|reorder\s+from|supplier.*order|order.*supplier)/.test(
      lower
    )
  ) {
    const supplierName = extractSupplierName(trimmed) ?? "Surat Textile Hub";
    return {
      intent: "create_purchase_order",
      label: "Create Purchase Order",
      confidence: 0.94,
      params: {
        supplierName,
        productQuery: /low[\s-]*stock/i.test(lower)
          ? "low-stock"
          : extractProductQuery(trimmed, color, size),
      },
      requiresConfirmation: true,
      displayText: `Create purchase order for low-stock items from ${supplierName}`,
      rawText: trimmed,
    };
  }

  // 2. Record Udhar Payment (check BEFORE get_pending_udhar)
  if (
    /(record|receive|received|collect|paid|pay|kattadu|ichadu|vasool).*?(payment|udhar|baaki|dues|₹|\brs\b|\d+)|(?:payment|udhar|baaki)\s+(?:from|nunchi|received)/.test(
      lower
    ) &&
    !/\bexpense\b|\bkharchu\b|\belectricity\b/.test(lower)
  ) {
    const paymentAmount = amount ?? extractFirstNumber(normalized) ?? 0;
    const payer = customerName ?? "Ramesh";
    return {
      intent: "record_udhar_payment",
      label: "Record Udhar Payment",
      confidence: 0.93,
      params: {
        amount: paymentAmount,
        customerName: payer,
      },
      requiresConfirmation: true,
      displayText: `Record ₹${paymentAmount.toLocaleString("en-IN")} udhar payment from ${payer}`,
      rawText: trimmed,
    };
  }

  // 3. Record Expense
  if (
    /(expense|kharchu|karchu|spent|spend)/.test(lower) ||
    (/(add|record|log)\s+/.test(lower) &&
      (amount !== undefined || /electricity|rent|tea|transport|packaging/.test(lower)) &&
      !/\bpieces?\b|\bpcs\b|\bstock\b|\bshirt|\bsaree|\bkurti/.test(lower))
  ) {
    const expenseAmount = amount ?? extractFirstNumber(normalized) ?? 0;
    const category = inferExpenseCategory(lower);
    const description = extractExpenseDescription(trimmed);
    return {
      intent: "record_expense",
      label: "Record Expense",
      confidence: 0.93,
      params: {
        amount: expenseAmount,
        category,
        description,
      },
      requiresConfirmation: true,
      displayText: `Record ₹${expenseAmount.toLocaleString("en-IN")} ${category} expense`,
      rawText: trimmed,
    };
  }

  // 4. Create Bill / Invoice
  if (
    /(\bbill\b|invoice|billing|sell|sale\s+for|cheyyi.*bill|bill\s+cheyyi)/.test(lower) &&
    !/electricity\s+bill|power\s+bill|current\s+bill/.test(lower)
  ) {
    const qty = extractFirstNumber(normalized) ?? 1;
    const buyer = customerName ?? "Walk-in Customer";
    const productQuery = extractProductQuery(trimmed, color, size, buyer);
    const paymentMode: ParsedVoiceParams["paymentMode"] = /udhar|credit|baaki/.test(lower)
      ? "udhar"
      : /upi|gpay|phonepe/.test(lower)
        ? "upi"
        : /card/.test(lower)
          ? "card"
          : "cash";

    return {
      intent: "create_bill",
      label: "Create Bill",
      confidence: 0.94,
      params: {
        quantity: qty,
        productQuery,
        color,
        size,
        customerName: buyer,
        paymentMode,
      },
      requiresConfirmation: true,
      displayText: `Create bill for ${qty} ${productQuery || "item"}${size ? ` (${size})` : ""} for ${buyer}`,
      rawText: trimmed,
    };
  }

  // 5. Add Stock
  if (
    /(add|restock|update|receive|increase|new stock|veeyi|kalupu)/.test(lower) &&
    /(stock|pieces?|pcs|units?|shirt|saree|kurti|trouser|dupatta|raymond|uppada|cotton|linen)/.test(
      lower
    )
  ) {
    const qty = extractFirstNumber(normalized) ?? 10;
    const productQuery = extractProductQuery(trimmed, color, size);
    return {
      intent: "add_stock",
      label: "Add Stock",
      confidence: 0.92,
      params: {
        quantity: qty,
        productQuery,
        color,
        size,
      },
      requiresConfirmation: true,
      displayText: `Add ${qty} pcs to ${productQuery || "inventory"}${size ? ` (Size ${size})` : ""}`,
      rawText: trimmed,
    };
  }

  // 6. Get Low Stock / Purchase List
  if (
    /(low[\s-]*stock|purchase list|out of stock|running low|shortage|reorder|takkuva|aipoindi)/.test(
      lower
    )
  ) {
    return {
      intent: "get_low_stock",
      label: "Low Stock Alert",
      confidence: 0.93,
      params: {},
      requiresConfirmation: false,
      displayText: "Prepare purchase list for low-stock items",
      rawText: trimmed,
    };
  }

  // 7. Get Best Sellers
  if (
    /(best[\s-]*sell|top\s*\d*|most\s*sold|popular|fast\s*moving|ekkuva\s*ammudu)/.test(
      lower
    )
  ) {
    const limit = extractFirstNumber(normalized) ?? 5;
    return {
      intent: "get_best_sellers",
      label: "Best Sellers",
      confidence: 0.92,
      params: {
        limit: Math.min(10, Math.max(1, limit)),
        timeframe: /today|eeroju/.test(lower) ? "today" : "month",
      },
      requiresConfirmation: false,
      displayText: `Show top ${Math.min(10, Math.max(1, limit))} selling products this month`,
      rawText: trimmed,
    };
  }

  // 8. Tomorrow's Preparation Plan
  if (
    /(tomorrow|repati|repaki|prep|preparation|briefing|plan\s*for\s*tomorrow)/.test(lower)
  ) {
    return {
      intent: "get_tomorrow_plan",
      label: "Tomorrow's Prep Plan",
      confidence: 0.95,
      params: { timeframe: "today" },
      requiresConfirmation: false,
      displayText: "Generate tomorrow's shop preparation plan",
      rawText: trimmed,
    };
  }

  // 9. Get Daily Sales & Profit
  if (
    /(sales|profit|revenue|turnover|earning|income|ammu|laabham|dabbulu)/.test(lower) &&
    /(today|eeroju|eroju|daily|total|entha)/.test(lower)
  ) {
    return {
      intent: "get_daily_sales",
      label: "Daily Sales & Profit",
      confidence: 0.94,
      params: { timeframe: "today" },
      requiresConfirmation: false,
      displayText: "Check today's total sales and profit",
      rawText: trimmed,
    };
  }

  // 9. Get Pending Udhar
  if (
    /(udhar|pending\s*(?:customer\s*)?payments?|dues|baaki|baki|credit\s*balance|receivable|dabbulu\s*ravali)/.test(
      lower
    )
  ) {
    return {
      intent: "get_pending_udhar",
      label: "Pending Udhar",
      confidence: 0.93,
      params: { customerName },
      requiresConfirmation: false,
      displayText: "Show pending customer udhar payments",
      rawText: trimmed,
    };
  }

  // 10. Get Tailoring / Alteration Status
  if (
    /(tailor|alteration|stitching|blouse|hemming|pico|fitting|due\s*today|delivery\s*today)/.test(
      lower
    )
  ) {
    return {
      intent: "get_tailoring_status",
      label: "Tailoring Status",
      confidence: 0.93,
      params: { timeframe: /today|eeroju/.test(lower) ? "today" : "week" },
      requiresConfirmation: false,
      displayText: "Check tailoring & alteration jobs due today",
      rawText: trimmed,
    };
  }

  // 11. Get Stock (English + Telugu/Tenglish)
  if (
    /(stock|how many|left|available|inventory|entha|enni|undi|unnayi|unnaayi|shirts?|sarees?|kurtis?|trousers?|dupattas?|uppada|raymond|pochampally|banarasi)/.test(
      lower
    )
  ) {
    const productQuery = extractProductQuery(trimmed, color, size);
    return {
      intent: "get_stock",
      label: "Stock Check",
      confidence: 0.9,
      params: {
        productQuery,
        color,
        size,
      },
      requiresConfirmation: false,
      displayText: `Check stock for ${[color, productQuery, size ? `Size ${size}` : ""].filter(Boolean).join(" ") || "all items"}`,
      rawText: trimmed,
    };
  }

  return {
    intent: "unknown",
    label: "Help & Suggestions",
    confidence: 0.25,
    params: {},
    requiresConfirmation: false,
    displayText: `Could not match "${trimmed}" to an action`,
    rawText: trimmed,
  };
}
