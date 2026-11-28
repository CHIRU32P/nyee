export type ClassValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | Record<string, boolean | null | undefined>
  | ClassValue[];

/**
 * Merges Tailwind / conditional class names cleanly without external dependencies.
 */
export function cn(...inputs: ClassValue[]): string {
  const classes: string[] = [];

  for (const input of inputs) {
    if (!input) continue;
    if (typeof input === "string" || typeof input === "number") {
      classes.push(String(input));
    } else if (Array.isArray(input)) {
      const inner = cn(...input);
      if (inner) classes.push(inner);
    } else if (typeof input === "object") {
      for (const [key, val] of Object.entries(input)) {
        if (val) classes.push(key);
      }
    }
  }

  return classes.join(" ");
}

/**
 * Formats an INR number using Indian numbering system (e.g., ₹1,23,456.00).
 */
export function formatCurrency(
  amount: number,
  options?: { decimals?: number; compact?: boolean }
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const decimals = options?.decimals ?? 2;

  if (options?.compact && Math.abs(safeAmount) >= 100000) {
    const lakhs = safeAmount / 100000;
    return `₹${lakhs.toFixed(2)}L`;
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeAmount);
}

/**
 * Formats an ISO date string into readable Indian short date (e.g., 25 Nov 2026).
 */
export function formatDate(
  dateInput: string | Date,
  format: "short" | "medium" | "full" = "medium"
): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "—";

  if (format === "short") {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
    }).format(date);
  }

  if (format === "full") {
    return new Intl.DateTimeFormat("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date);
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Formats an ISO date string into local time (e.g., 10:15 AM).
 */
export function formatTime(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/**
 * Formats an ISO date string into readable Indian date and time.
 */
export function formatDateTime(dateInput: string | Date): string {
  return `${formatDate(dateInput, "medium")} · ${formatTime(dateInput)}`;
}

/**
 * Generates a WhatsApp deep link with pre-filled message.
 */
export function generateWhatsAppLink(phone: string, message: string): string {
  const cleanPhone = phone.replace(/[^0-9]/g, "");
  const fullPhone = cleanPhone.startsWith("91") ? cleanPhone : `91${cleanPhone}`;
  return `https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`;
}

/**
 * Generates a standardized retail SKU like NYE-SHR-LIN-L-BLU.
 */
export function generateSKU(
  category: string,
  name: string,
  size = "FREE",
  color = "STD"
): string {
  const clean = (val: string, len: number) =>
    val
      .replace(/[^a-zA-Z0-9]/g, "")
      .toUpperCase()
      .slice(0, len)
      .padEnd(Math.min(len, 2), "X");

  const catPart = clean(category, 3);
  const namePart = clean(name, 3);
  const sizePart = clean(size, 4);
  const colorPart = clean(color, 3);
  const suffix = Math.floor(100 + Math.random() * 900);

  return `${catPart}-${namePart}-${sizePart}-${colorPart}-${suffix}`;
}

/**
 * Generates a 13-digit Indian GS1 (890 prefix) EAN-13 barcode with valid check digit.
 */
export function generateBarcode(prefix = "890"): string {
  const cleanPrefix = prefix.replace(/\D/g, "").slice(0, 3).padEnd(3, "8");
  let digits = cleanPrefix;
  while (digits.length < 12) {
    digits += Math.floor(Math.random() * 10).toString();
  }

  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const num = Number(digits[i]);
    sum += i % 2 === 0 ? num : num * 3;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return `${digits}${checkDigit}`;
}

/**
 * Calculates CGST, SGST, and total for a given base amount (or tax-inclusive amount).
 */
export function calculateGST(
  amount: number,
  gstPercent: number,
  inclusive = false
): {
  taxableAmount: number;
  cgst: number;
  sgst: number;
  totalGst: number;
  total: number;
} {
  const safeAmount = Math.max(0, Number.isFinite(amount) ? amount : 0);
  const safeRate = Math.max(0, Number.isFinite(gstPercent) ? gstPercent : 0);

  if (inclusive) {
    const taxableAmount = Number(
      (safeAmount / (1 + safeRate / 100)).toFixed(2)
    );
    const totalGst = Number((safeAmount - taxableAmount).toFixed(2));
    const cgst = Number((totalGst / 2).toFixed(2));
    const sgst = Number((totalGst - cgst).toFixed(2));
    return {
      taxableAmount,
      cgst,
      sgst,
      totalGst,
      total: Number(safeAmount.toFixed(2)),
    };
  }

  const cgst = Number(((safeAmount * (safeRate / 2)) / 100).toFixed(2));
  const sgst = Number(((safeAmount * (safeRate / 2)) / 100).toFixed(2));
  const totalGst = Number((cgst + sgst).toFixed(2));
  const total = Number((safeAmount + totalGst).toFixed(2));

  return {
    taxableAmount: Number(safeAmount.toFixed(2)),
    cgst,
    sgst,
    totalGst,
    total,
  };
}

/**
 * Generates an NPCI-compliant UPI deep link for QR payment generation.
 */
export function generateUPILink(
  upiId: string,
  amount: number,
  note = "Bill Payment",
  payeeName = "Sri Lakshmi Textiles & Readymades"
): string {
  const params = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    am: Math.max(0, amount).toFixed(2),
    cu: "INR",
    tn: note,
  });
  return `upi://pay?${params.toString()}`;
}
