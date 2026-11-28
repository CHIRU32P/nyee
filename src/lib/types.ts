export type UserRole = "Owner" | "Manager" | "Cashier";

export interface Shop {
  id: string;
  shop_id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  gstin: string;
  upi_id: string;
  currency: "INR";
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  shop_id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  pin?: string;
  avatar_url?: string;
  is_active: boolean;
  created_at: string;
}

export interface SareeFields {
  fabric: string;
  weave: string;
  borderType: string;
  blousePieceIncluded: boolean;
  lengthMeters?: number;
  zariType?: string;
}

export interface ProductVariant {
  id: string;
  shop_id: string;
  product_id: string;
  size: string;
  color: string;
  sku: string;
  barcode: string;
  costPrice: number;
  sellingPrice: number;
  mrp: number;
  gstPercent: number;
  stockQty: number;
  reorderThreshold: number;
  lastSoldAt?: string;
  created_at: string;
}

export interface Product {
  id: string;
  shop_id: string;
  name: string;
  category: string;
  brand: string;
  hsnCode: string;
  description?: string;
  sareeFields?: SareeFields;
  variants: ProductVariant[];
  isActive: boolean;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  shop_id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  gstin?: string;
  udharBalance: number;
  creditLimit: number;
  loyaltyPoints: number;
  totalSpent: number;
  lastVisitAt?: string;
  created_at: string;
}

export type UdharTransactionType = "credit" | "payment";

export interface UdharTransaction {
  id: string;
  shop_id: string;
  customer_id: string;
  sale_id?: string;
  type: UdharTransactionType;
  amount: number;
  paymentMode?: "Cash" | "UPI" | "Card";
  note?: string;
  created_by: string;
  created_at: string;
}

export interface Supplier {
  id: string;
  shop_id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  gstin?: string;
  paymentTermsDays: number;
  outstandingPayable: number;
  categories: string[];
  created_at: string;
}

export interface PurchaseItem {
  id: string;
  shop_id: string;
  purchase_id: string;
  product_id: string;
  variant_id: string;
  productName: string;
  sku: string;
  qty: number;
  costPrice: number;
  gstPercent: number;
  taxAmount: number;
  lineTotal: number;
}

export type PurchasePaymentStatus = "Paid" | "Partial" | "Unpaid";

export interface Purchase {
  id: string;
  shop_id: string;
  supplier_id: string;
  supplierName: string;
  invoiceNumber: string;
  invoiceDate: string;
  items: PurchaseItem[];
  subtotal: number;
  totalGst: number;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: PurchasePaymentStatus;
  notes?: string;
  created_at: string;
}

export interface SaleItem {
  id: string;
  shop_id: string;
  sale_id?: string;
  product_id: string;
  variant_id: string;
  productName: string;
  variantLabel: string;
  sku: string;
  qty: number;
  unitPrice: number;
  mrp: number;
  discountPercent: number;
  discountAmount: number;
  taxableAmount: number;
  gstPercent: number;
  cgst: number;
  sgst: number;
  lineTotal: number;
}

export type PaymentMethod = "Cash" | "UPI" | "Card" | "Udhar" | "Split";
export type SaleStatus = "Completed" | "Returned" | "Draft";

export interface Sale {
  id: string;
  shop_id: string;
  invoiceNumber: string;
  customer_id?: string;
  customerName?: string;
  customerPhone?: string;
  items: SaleItem[];
  subtotal: number;
  totalDiscount: number;
  cgstTotal: number;
  sgstTotal: number;
  roundOff: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  upiRef?: string;
  amountPaid: number;
  udharAmount: number;
  cashierId: string;
  cashierName: string;
  status: SaleStatus;
  notes?: string;
  created_at: string;
}

export type TailoringJobStatus = "Pending" | "Ready" | "Delivered";
export type TailoringJobType = "hemming" | "fitting" | "fall-pico" | "maggam";

export interface TailoringJob {
  id: string;
  shop_id: string;
  ticketNumber: string;
  customer_id?: string;
  customerName: string;
  customerPhone: string;
  sale_id?: string;
  garmentDescription: string;
  type: TailoringJobType;
  status: TailoringJobStatus;
  tailorName: string;
  measurements?: string;
  notes?: string;
  charges: number;
  advancePaid: number;
  balanceDue: number;
  dueDate: string;
  deliveredAt?: string;
  created_at: string;
}

export type ExpenseCategory =
  | "chai"
  | "electricity"
  | "staff advance"
  | "transport"
  | "tailoring";

export interface Expense {
  id: string;
  shop_id: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  paymentMode: "Cash" | "UPI" | "Bank";
  paidTo?: string;
  receiptRef?: string;
  recordedBy: string;
  date: string;
  created_at: string;
}

export type AutomationTrigger =
  | "low_stock"
  | "udhar_overdue"
  | "tailoring_ready"
  | "eod_summary"
  | "dead_stock"
  | "festival_promo";

export type AutomationChannel = "WhatsApp" | "SMS" | "In-App" | "Voice";

export interface AutomationRule {
  id: string;
  shop_id: string;
  name: string;
  description: string;
  trigger: AutomationTrigger;
  channel: AutomationChannel;
  conditionValue?: number;
  isEnabled: boolean;
  lastTriggeredAt?: string;
  executionCount: number;
  created_at: string;
}

export interface VoiceAuditLog {
  id: string;
  shop_id: string;
  user_id: string;
  transcript: string;
  detectedIntent: string;
  entities: Record<string, string | number | boolean>;
  actionTaken: string;
  status: "Executed" | "Confirmed" | "Cancelled" | "Failed";
  confidence: number;
  created_at: string;
}

export interface DashboardKPIs {
  shop_id: string;
  date: string;
  todaySalesTotal: number;
  todayBillsCount: number;
  avgBillValue: number;
  todayExpensesTotal: number;
  netCashInDrawer: number;
  upiCollectionToday: number;
  pendingUdharTotal: number;
  lowStockCount: number;
  deadSizeCount: number;
  pendingTailoringCount: number;
  salesGrowthPercent: number;
}

export interface EODReconciliation {
  id: string;
  shop_id: string;
  date: string;
  openingCash: number;
  cashSales: number;
  upiSales: number;
  cardSales: number;
  udharSales: number;
  udharRecoveredCash: number;
  udharRecoveredUpi: number;
  cashExpenses: number;
  expectedClosingCash: number;
  actualClosingCash: number;
  variance: number;
  closedBy: string;
  notes?: string;
  closedAt: string;
}

export interface LowStockAlertItem {
  product: Product;
  variant: ProductVariant;
  deficit: number;
}

export interface DeadSizeAlertItem {
  product: Product;
  variant: ProductVariant;
  daysUnsold: number;
  tiedUpCapital: number;
}
