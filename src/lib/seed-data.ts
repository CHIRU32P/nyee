export const DEFAULT_SHOP_ID = '11111111-1111-4111-8111-111111111101';
export const DEFAULT_OWNER_ID = '22222222-2222-4222-8222-222222222201';
export const DEFAULT_MANAGER_ID = '22222222-2222-4222-8222-222222222202';
export const DEFAULT_CASHIER_ID = '22222222-2222-4222-8222-222222222203';

export interface SeedShop {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  gstin: string;
  is_gst_registered: boolean;
  phone: string;
  email: string;
  upi_id: string;
  invoice_prefix: string;
  logo_url: string;
}

export interface SeedUser {
  id: string;
  shop_id: string;
  name: string;
  email: string;
  phone: string;
  role: 'Owner' | 'Manager' | 'Cashier';
  avatar_url: string | null;
}

export interface SeedProduct {
  id: string;
  shop_id: string;
  name: string;
  category: string;
  subcategory: string;
  brand: string;
  description: string;
  hsn_code: string;
  gst_percent: number;
  fabric_weave: string | null;
  border_type: string | null;
  blouse_piece_included: boolean;
  is_active: boolean;
}

export interface SeedProductVariant {
  id: string;
  product_id: string;
  shop_id: string;
  size: string;
  color: string;
  sku: string;
  barcode: string;
  cost_price: number;
  selling_price: number;
  mrp: number;
  stock_qty: number;
  reorder_threshold: number;
  last_sold_days_ago: number | null;
}

export interface SeedCustomer {
  id: string;
  shop_id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string;
  loyalty_points: number;
  total_purchases: number;
}

export interface SeedSupplier {
  id: string;
  shop_id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  gstin: string;
  categories: string[];
}

export interface SeedSale {
  id: string;
  shop_id: string;
  customer_id: string | null;
  invoice_number: string;
  subtotal: number;
  discount_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  total_amount: number;
  payment_mode: 'Cash' | 'UPI' | 'Card' | 'Udhar' | 'Split';
  cash_amount: number;
  upi_amount: number;
  card_amount: number;
  udhar_amount: number;
  is_return: boolean;
  original_sale_id: string | null;
  notes: string | null;
  created_by: string;
  days_ago: number;
  hour: number;
}

export interface SeedSaleItem {
  id: string;
  sale_id: string;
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
}

export interface SeedUdharTransaction {
  id: string;
  shop_id: string;
  customer_id: string;
  sale_id: string | null;
  type: 'credit' | 'payment';
  amount: number;
  balance_after: number;
  notes: string;
  days_ago: number;
}

export interface SeedPurchase {
  id: string;
  shop_id: string;
  supplier_id: string;
  po_number: string;
  total_amount: number;
  status: 'draft' | 'ordered' | 'received' | 'partial';
  notes: string;
  received_days_ago: number | null;
}

export interface SeedPurchaseItem {
  id: string;
  purchase_id: string;
  variant_id: string;
  quantity: number;
  cost_price: number;
  received_qty: number;
}

export interface SeedTailoringJob {
  id: string;
  shop_id: string;
  sale_id: string | null;
  customer_id: string;
  job_type: 'hemming' | 'fitting' | 'fall-pico' | 'maggam' | 'other';
  description: string;
  tailor_name: string;
  charges: number;
  due_days_offset: number;
  status: 'Pending' | 'Ready' | 'Delivered';
  notes: string;
}

export interface SeedExpense {
  id: string;
  shop_id: string;
  category:
    | 'chai_snacks'
    | 'electricity'
    | 'staff_advance'
    | 'transport'
    | 'tailoring'
    | 'rent'
    | 'maintenance'
    | 'other';
  description: string;
  amount: number;
  payment_mode: string;
  created_by: string;
  days_ago: number;
}

export interface SeedAutomationRule {
  id: string;
  shop_id: string;
  name: string;
  type: 'low_stock_alert' | 'eod_summary' | 'udhar_reminder' | 'dead_size_clearance';
  is_enabled: boolean;
  config: Record<string, unknown>;
  last_run_days_ago: number | null;
}

export interface SeedVoiceAuditLog {
  id: string;
  shop_id: string;
  user_id: string;
  transcript: string;
  intent: string;
  action_type: string;
  action_data: Record<string, unknown>;
  was_confirmed: boolean;
  days_ago: number;
}

export const SEED_SHOP: SeedShop = {
  id: DEFAULT_SHOP_ID,
  name: 'Sri Lakshmi Textiles & Readymades',
  address: 'Door No. 28-14-12, Main Road, Jagadamba Junction',
  city: 'Visakhapatnam',
  state: 'Andhra Pradesh',
  gstin: '37AABCS1234F1Z5',
  is_gst_registered: true,
  phone: '+91 891 2564789',
  email: 'accounts@srilakshmitextiles.in',
  upi_id: 'srilakshmitextiles@okicici',
  invoice_prefix: 'SLT',
  logo_url: '/images/shop-logo.png',
};

export const SEED_USERS: SeedUser[] = [
  {
    id: DEFAULT_OWNER_ID,
    shop_id: DEFAULT_SHOP_ID,
    name: 'Suresh Kumar',
    email: 'suresh@srilakshmitextiles.in',
    phone: '9848112233',
    role: 'Owner',
    avatar_url: null,
  },
  {
    id: DEFAULT_MANAGER_ID,
    shop_id: DEFAULT_SHOP_ID,
    name: 'Padmavathi Devi',
    email: 'padma@srilakshmitextiles.in',
    phone: '9848223344',
    role: 'Manager',
    avatar_url: null,
  },
  {
    id: DEFAULT_CASHIER_ID,
    shop_id: DEFAULT_SHOP_ID,
    name: 'Raju Naidu',
    email: 'raju@srilakshmitextiles.in',
    phone: '9848334455',
    role: 'Cashier',
    avatar_url: null,
  },
];

export const SEED_PRODUCTS: SeedProduct[] = [
  {
    id: '33333333-3333-4333-8333-333333333301',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Uppada Pattu Bridal Saree',
    category: 'Sarees',
    subcategory: 'Silk Sarees',
    brand: 'Uppada Weavers Co-op',
    description: 'Handloom pure silk Uppada pattu saree with jamdani motifs',
    hsn_code: '5007',
    gst_percent: 5,
    fabric_weave: 'Uppada Pattu',
    border_type: 'Gold Zari Temple Border',
    blouse_piece_included: true,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333302',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Kanchipuram Pure Silk Saree',
    category: 'Sarees',
    subcategory: 'Wedding Silk',
    brand: 'Kanchi Looms',
    description: 'Traditional Kanchipuram mulberry silk saree with rich pallu',
    hsn_code: '5007',
    gst_percent: 5,
    fabric_weave: 'Kanchipuram',
    border_type: 'Korvai Zari Border',
    blouse_piece_included: true,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333303',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Mangalagiri Cotton Handloom Saree',
    category: 'Sarees',
    subcategory: 'Daily Cotton',
    brand: 'Mangalagiri Guild',
    description: 'Breathable coastal Andhra handloom cotton saree',
    hsn_code: '5208',
    gst_percent: 5,
    fabric_weave: 'Cotton',
    border_type: 'Nizam Zari Border',
    blouse_piece_included: true,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333304',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Banarasi Georgette Party Saree',
    category: 'Sarees',
    subcategory: 'Party Wear',
    brand: 'Varanasi Looms',
    description: 'Lightweight georgette saree with silver zari floral jaal',
    hsn_code: '5407',
    gst_percent: 5,
    fabric_weave: 'Georgette',
    border_type: 'Zari Meenakari Border',
    blouse_piece_included: true,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333305',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Pochampally Ikat Silk Saree',
    category: 'Sarees',
    subcategory: 'Festive Silk',
    brand: 'Telangana Handlooms',
    description: 'Authentic double ikat patola weave silk saree',
    hsn_code: '5007',
    gst_percent: 5,
    fabric_weave: 'Pochampally Ikat',
    border_type: 'Contrast Zari Border',
    blouse_piece_included: true,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333306',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Peter England Formal Linen Shirt',
    category: 'Shirts',
    subcategory: 'Formal Shirts',
    brand: 'Peter England',
    description: 'Slim fit pure cotton-linen blend office wear shirt',
    hsn_code: '6205',
    gst_percent: 12,
    fabric_weave: null,
    border_type: null,
    blouse_piece_included: false,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333307',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Ramraj Pure Cotton Checks Shirt',
    category: 'Shirts',
    subcategory: 'Casual Shirts',
    brand: 'Ramraj Cotton',
    description: '100% combed cotton checks casual & festive shirt',
    hsn_code: '6205',
    gst_percent: 5,
    fabric_weave: null,
    border_type: null,
    blouse_piece_included: false,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333308',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Allen Solly Oxford Casual Shirt',
    category: 'Shirts',
    subcategory: 'Casual Shirts',
    brand: 'Allen Solly',
    description: 'Washed Oxford weave button-down shirt',
    hsn_code: '6205',
    gst_percent: 12,
    fabric_weave: null,
    border_type: null,
    blouse_piece_included: false,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333309',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Raymond Stretch Formal Trouser',
    category: 'Shirts',
    subcategory: 'Formal Pants',
    brand: 'Raymond',
    description: 'Poly-viscose wrinkle-resistant formal trousers',
    hsn_code: '6203',
    gst_percent: 12,
    fabric_weave: null,
    border_type: null,
    blouse_piece_included: false,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333310',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Louis Philippe Chino Trouser',
    category: 'Shirts',
    subcategory: 'Formal Pants',
    brand: 'Louis Philippe',
    description: 'Tailored stretch cotton formal & smart-casual pants',
    hsn_code: '6203',
    gst_percent: 12,
    fabric_weave: null,
    border_type: null,
    blouse_piece_included: false,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333311',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Biba Anarkali Embroidered Kurti',
    category: 'Kurtis',
    subcategory: 'Festive Kurtis',
    brand: 'Biba',
    description: 'Rayon flared Anarkali kurti with gold foil print',
    hsn_code: '6204',
    gst_percent: 12,
    fabric_weave: null,
    border_type: null,
    blouse_piece_included: false,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333312',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Aurelia Straight Cotton Kurti',
    category: 'Kurtis',
    subcategory: 'Daily Kurtis',
    brand: 'Aurelia',
    description: 'Straight cut breathable office & college kurti',
    hsn_code: '6204',
    gst_percent: 5,
    fabric_weave: null,
    border_type: null,
    blouse_piece_included: false,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333313',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Kalamkari Printed Kurti Set',
    category: 'Kurtis',
    subcategory: 'Kurti Sets',
    brand: 'Jaipur Vastra',
    description: 'Authentic Kalamkari cotton kurti with matching palazzo',
    hsn_code: '6204',
    gst_percent: 5,
    fabric_weave: null,
    border_type: null,
    blouse_piece_included: false,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333314',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Boys Ethnic Kurta Pyjama Set',
    category: 'Kids Wear',
    subcategory: 'Ethnic Kids',
    brand: 'Little Nawab',
    description: 'Festive silk-blend kurta with pyjama for boys',
    hsn_code: '6205',
    gst_percent: 5,
    fabric_weave: null,
    border_type: null,
    blouse_piece_included: false,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333315',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Girls Pattu Pavadai Set',
    category: 'Kids Wear',
    subcategory: 'Girls Ethnic',
    brand: 'Kanchi Kids',
    description: 'Traditional South Indian pattu pavadai sattai',
    hsn_code: '6204',
    gst_percent: 5,
    fabric_weave: 'Art Silk',
    border_type: 'Zari Border',
    blouse_piece_included: false,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333316',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Bata Classic Leather Loafer',
    category: 'Footwear',
    subcategory: 'Men Formal',
    brand: 'Bata',
    description: 'Cushioned formal slip-on leather shoes',
    hsn_code: '6403',
    gst_percent: 12,
    fabric_weave: null,
    border_type: null,
    blouse_piece_included: false,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333317',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Metro Kolhapuri Ethnic Wedge',
    category: 'Footwear',
    subcategory: 'Women Ethnic',
    brand: 'Metro',
    description: 'Handcrafted gold-toned festive wedge sandals',
    hsn_code: '6404',
    gst_percent: 12,
    fabric_weave: null,
    border_type: null,
    blouse_piece_included: false,
    is_active: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333318',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Kalamkari Pure Silk Dupatta',
    category: 'Accessories',
    subcategory: 'Dupattas',
    brand: 'Srikalahasti Arts',
    description: 'Hand-painted Kalamkari silk stole/dupatta',
    hsn_code: '6214',
    gst_percent: 5,
    fabric_weave: null,
    border_type: null,
    blouse_piece_included: false,
    is_active: true,
  },
];

export const SEED_VARIANTS: SeedProductVariant[] = [
  {
    id: '44444444-4444-4444-8444-444444444401',
    product_id: '33333333-3333-4333-8333-333333333301',
    shop_id: DEFAULT_SHOP_ID,
    size: 'Free Size',
    color: 'Crimson Red',
    sku: 'SLT-UPP-RED-01',
    barcode: '8901234000011',
    cost_price: 6200,
    selling_price: 8450,
    mrp: 9500,
    stock_qty: 7,
    reorder_threshold: 3,
    last_sold_days_ago: 1,
  },
  {
    id: '44444444-4444-4444-8444-444444444402',
    product_id: '33333333-3333-4333-8333-333333333301',
    shop_id: DEFAULT_SHOP_ID,
    size: 'Free Size',
    color: 'Peacock Blue',
    sku: 'SLT-UPP-BLU-02',
    barcode: '8901234000028',
    cost_price: 6200,
    selling_price: 8450,
    mrp: 9500,
    stock_qty: 2,
    reorder_threshold: 3,
    last_sold_days_ago: 0,
  },
  {
    id: '44444444-4444-4444-8444-444444444403',
    product_id: '33333333-3333-4333-8333-333333333302',
    shop_id: DEFAULT_SHOP_ID,
    size: 'Free Size',
    color: 'Royal Maroon',
    sku: 'SLT-KAN-MAR-01',
    barcode: '8901234000035',
    cost_price: 11500,
    selling_price: 15500,
    mrp: 17500,
    stock_qty: 4,
    reorder_threshold: 2,
    last_sold_days_ago: 2,
  },
  {
    id: '44444444-4444-4444-8444-444444444404',
    product_id: '33333333-3333-4333-8333-333333333302',
    shop_id: DEFAULT_SHOP_ID,
    size: 'Free Size',
    color: 'Mustard Gold',
    sku: 'SLT-KAN-GLD-02',
    barcode: '8901234000042',
    cost_price: 11800,
    selling_price: 15900,
    mrp: 18000,
    stock_qty: 1,
    reorder_threshold: 2,
    last_sold_days_ago: 1,
  },
  {
    id: '44444444-4444-4444-8444-444444444405',
    product_id: '33333333-3333-4333-8333-333333333303',
    shop_id: DEFAULT_SHOP_ID,
    size: 'Free Size',
    color: 'Sea Green',
    sku: 'SLT-MNG-GRN-01',
    barcode: '8901234000059',
    cost_price: 920,
    selling_price: 1450,
    mrp: 1650,
    stock_qty: 18,
    reorder_threshold: 5,
    last_sold_days_ago: 2,
  },
  {
    id: '44444444-4444-4444-8444-444444444406',
    product_id: '33333333-3333-4333-8333-333333333303',
    shop_id: DEFAULT_SHOP_ID,
    size: 'Free Size',
    color: 'Indigo Blue',
    sku: 'SLT-MNG-IND-02',
    barcode: '8901234000066',
    cost_price: 920,
    selling_price: 1450,
    mrp: 1650,
    stock_qty: 14,
    reorder_threshold: 5,
    last_sold_days_ago: 3,
  },
  {
    id: '44444444-4444-4444-8444-444444444407',
    product_id: '33333333-3333-4333-8333-333333333304',
    shop_id: DEFAULT_SHOP_ID,
    size: 'Free Size',
    color: 'Emerald Wine',
    sku: 'SLT-BAN-WIN-01',
    barcode: '8901234000073',
    cost_price: 2400,
    selling_price: 3650,
    mrp: 4200,
    stock_qty: 9,
    reorder_threshold: 4,
    last_sold_days_ago: 3,
  },
  {
    id: '44444444-4444-4444-8444-444444444408',
    product_id: '33333333-3333-4333-8333-333333333305',
    shop_id: DEFAULT_SHOP_ID,
    size: 'Free Size',
    color: 'Magenta Temple',
    sku: 'SLT-POC-MAG-01',
    barcode: '8901234000079',
    cost_price: 4100,
    selling_price: 5950,
    mrp: 6800,
    stock_qty: 5,
    reorder_threshold: 3,
    last_sold_days_ago: 4,
  },
  {
    id: '44444444-4444-4444-8444-444444444409',
    product_id: '33333333-3333-4333-8333-333333333306',
    shop_id: DEFAULT_SHOP_ID,
    size: 'M',
    color: 'White',
    sku: 'SLT-PE-WHT-M',
    barcode: '8901234000080',
    cost_price: 980,
    selling_price: 1599,
    mrp: 1799,
    stock_qty: 15,
    reorder_threshold: 5,
    last_sold_days_ago: 0,
  },
  {
    id: '44444444-4444-4444-8444-444444444410',
    product_id: '33333333-3333-4333-8333-333333333306',
    shop_id: DEFAULT_SHOP_ID,
    size: 'L',
    color: 'White',
    sku: 'SLT-PE-WHT-L',
    barcode: '8901234000097',
    cost_price: 980,
    selling_price: 1599,
    mrp: 1799,
    stock_qty: 3,
    reorder_threshold: 5,
    last_sold_days_ago: 0,
  },
  {
    id: '44444444-4444-4444-8444-444444444411',
    product_id: '33333333-3333-4333-8333-333333333306',
    shop_id: DEFAULT_SHOP_ID,
    size: 'XL',
    color: 'Sky Blue',
    sku: 'SLT-PE-SKY-XL',
    barcode: '8901234000103',
    cost_price: 980,
    selling_price: 1599,
    mrp: 1799,
    stock_qty: 11,
    reorder_threshold: 5,
    last_sold_days_ago: 4,
  },
  {
    id: '44444444-4444-4444-8444-444444444412',
    product_id: '33333333-3333-4333-8333-333333333307',
    shop_id: DEFAULT_SHOP_ID,
    size: 'L',
    color: 'Ivory Checks',
    sku: 'SLT-RAM-CHK-L',
    barcode: '8901234000110',
    cost_price: 620,
    selling_price: 995,
    mrp: 1150,
    stock_qty: 22,
    reorder_threshold: 6,
    last_sold_days_ago: 4,
  },
  {
    id: '44444444-4444-4444-8444-444444444413',
    product_id: '33333333-3333-4333-8333-333333333307',
    shop_id: DEFAULT_SHOP_ID,
    size: 'XXL',
    color: 'Ivory Checks',
    sku: 'SLT-RAM-CHK-XXL',
    barcode: '8901234000127',
    cost_price: 650,
    selling_price: 1050,
    mrp: 1200,
    stock_qty: 4,
    reorder_threshold: 6,
    last_sold_days_ago: 5,
  },
  {
    id: '44444444-4444-4444-8444-444444444414',
    product_id: '33333333-3333-4333-8333-333333333308',
    shop_id: DEFAULT_SHOP_ID,
    size: 'M',
    color: 'Navy Blue',
    sku: 'SLT-AS-NAV-M',
    barcode: '8901234000134',
    cost_price: 1150,
    selling_price: 1899,
    mrp: 2199,
    stock_qty: 12,
    reorder_threshold: 4,
    last_sold_days_ago: 2,
  },
  {
    id: '44444444-4444-4444-8444-444444444415',
    product_id: '33333333-3333-4333-8333-333333333308',
    shop_id: DEFAULT_SHOP_ID,
    size: 'L',
    color: 'Olive Green',
    sku: 'SLT-AS-OLV-L',
    barcode: '8901234000141',
    cost_price: 1150,
    selling_price: 1899,
    mrp: 2199,
    stock_qty: 8,
    reorder_threshold: 4,
    last_sold_days_ago: 6,
  },
  {
    id: '44444444-4444-4444-8444-444444444416',
    product_id: '33333333-3333-4333-8333-333333333309',
    shop_id: DEFAULT_SHOP_ID,
    size: '32',
    color: 'Charcoal Grey',
    sku: 'SLT-RAY-CHR-32',
    barcode: '8901234000158',
    cost_price: 1100,
    selling_price: 1799,
    mrp: 1999,
    stock_qty: 14,
    reorder_threshold: 5,
    last_sold_days_ago: 0,
  },
  {
    id: '44444444-4444-4444-8444-444444444417',
    product_id: '33333333-3333-4333-8333-333333333309',
    shop_id: DEFAULT_SHOP_ID,
    size: '34',
    color: 'Black',
    sku: 'SLT-RAY-BLK-34',
    barcode: '8901234000165',
    cost_price: 1100,
    selling_price: 1799,
    mrp: 1999,
    stock_qty: 3,
    reorder_threshold: 5,
    last_sold_days_ago: 1,
  },
  {
    id: '44444444-4444-4444-8444-444444444418',
    product_id: '33333333-3333-4333-8333-333333333310',
    shop_id: DEFAULT_SHOP_ID,
    size: '32',
    color: 'Khaki Beige',
    sku: 'SLT-LP-KHK-32',
    barcode: '8901234000169',
    cost_price: 1280,
    selling_price: 2099,
    mrp: 2399,
    stock_qty: 10,
    reorder_threshold: 4,
    last_sold_days_ago: 3,
  },
  {
    id: '44444444-4444-4444-8444-444444444419',
    product_id: '33333333-3333-4333-8333-333333333311',
    shop_id: DEFAULT_SHOP_ID,
    size: 'M',
    color: 'Rani Pink',
    sku: 'SLT-BIB-PNK-M',
    barcode: '8901234000172',
    cost_price: 1350,
    selling_price: 2199,
    mrp: 2499,
    stock_qty: 10,
    reorder_threshold: 4,
    last_sold_days_ago: 5,
  },
  {
    id: '44444444-4444-4444-8444-444444444420',
    product_id: '33333333-3333-4333-8333-333333333311',
    shop_id: DEFAULT_SHOP_ID,
    size: 'L',
    color: 'Teal Blue',
    sku: 'SLT-BIB-TEL-L',
    barcode: '8901234000189',
    cost_price: 1350,
    selling_price: 2199,
    mrp: 2499,
    stock_qty: 6,
    reorder_threshold: 4,
    last_sold_days_ago: 3,
  },
  {
    id: '44444444-4444-4444-8444-444444444421',
    product_id: '33333333-3333-4333-8333-333333333312',
    shop_id: DEFAULT_SHOP_ID,
    size: 'S',
    color: 'Mustard',
    sku: 'SLT-AUR-MST-S',
    barcode: '8901234000196',
    cost_price: 540,
    selling_price: 899,
    mrp: 999,
    stock_qty: 16,
    reorder_threshold: 5,
    last_sold_days_ago: 2,
  },
  {
    id: '44444444-4444-4444-8444-444444444422',
    product_id: '33333333-3333-4333-8333-333333333312',
    shop_id: DEFAULT_SHOP_ID,
    size: 'XL',
    color: 'Coral Red',
    sku: 'SLT-AUR-COR-XL',
    barcode: '8901234000202',
    cost_price: 540,
    selling_price: 899,
    mrp: 999,
    stock_qty: 9,
    reorder_threshold: 5,
    last_sold_days_ago: 4,
  },
  {
    id: '44444444-4444-4444-8444-444444444423',
    product_id: '33333333-3333-4333-8333-333333333313',
    shop_id: DEFAULT_SHOP_ID,
    size: 'L',
    color: 'Rust Maroon',
    sku: 'SLT-KAL-RST-L',
    barcode: '8901234000219',
    cost_price: 820,
    selling_price: 1390,
    mrp: 1590,
    stock_qty: 11,
    reorder_threshold: 4,
    last_sold_days_ago: 1,
  },
  {
    id: '44444444-4444-4444-8444-444444444424',
    product_id: '33333333-3333-4333-8333-333333333314',
    shop_id: DEFAULT_SHOP_ID,
    size: '6-7Y',
    color: 'Gold Cream',
    sku: 'SLT-KID-KRT-6Y',
    barcode: '8901234000226',
    cost_price: 550,
    selling_price: 950,
    mrp: 1100,
    stock_qty: 13,
    reorder_threshold: 5,
    last_sold_days_ago: 5,
  },
  {
    id: '44444444-4444-4444-8444-444444444425',
    product_id: '33333333-3333-4333-8333-333333333315',
    shop_id: DEFAULT_SHOP_ID,
    size: '4-5Y',
    color: 'Parrot Green',
    sku: 'SLT-KID-PAV-4Y',
    barcode: '8901234000233',
    cost_price: 780,
    selling_price: 1350,
    mrp: 1550,
    stock_qty: 8,
    reorder_threshold: 4,
    last_sold_days_ago: 6,
  },
  {
    id: '44444444-4444-4444-8444-444444444426',
    product_id: '33333333-3333-4333-8333-333333333316',
    shop_id: DEFAULT_SHOP_ID,
    size: 'UK 8',
    color: 'Tan Brown',
    sku: 'SLT-BAT-TAN-8',
    barcode: '8901234000240',
    cost_price: 1100,
    selling_price: 1799,
    mrp: 1999,
    stock_qty: 6,
    reorder_threshold: 3,
    last_sold_days_ago: 3,
  },
  {
    id: '44444444-4444-4444-8444-444444444427',
    product_id: '33333333-3333-4333-8333-333333333316',
    shop_id: DEFAULT_SHOP_ID,
    size: 'UK 9',
    color: 'Black',
    sku: 'SLT-BAT-BLK-9',
    barcode: '8901234000257',
    cost_price: 1100,
    selling_price: 1799,
    mrp: 1999,
    stock_qty: 2,
    reorder_threshold: 3,
    last_sold_days_ago: 4,
  },
  {
    id: '44444444-4444-4444-8444-444444444428',
    product_id: '33333333-3333-4333-8333-333333333317',
    shop_id: DEFAULT_SHOP_ID,
    size: 'UK 6',
    color: 'Antique Gold',
    sku: 'SLT-MET-GLD-6',
    barcode: '8901234000264',
    cost_price: 750,
    selling_price: 1299,
    mrp: 1499,
    stock_qty: 7,
    reorder_threshold: 3,
    last_sold_days_ago: 6,
  },
  {
    id: '44444444-4444-4444-8444-444444444429',
    product_id: '33333333-3333-4333-8333-333333333318',
    shop_id: DEFAULT_SHOP_ID,
    size: 'Free Size',
    color: 'Mustard & Black',
    sku: 'SLT-DUP-KAL-01',
    barcode: '8901234000271',
    cost_price: 420,
    selling_price: 750,
    mrp: 899,
    stock_qty: 19,
    reorder_threshold: 5,
    last_sold_days_ago: 4,
  },
];

export const SEED_CUSTOMERS: SeedCustomer[] = [
  {
    id: '55555555-5555-4555-8555-555555555501',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Satyavati Rao',
    phone: '9848011223',
    email: 'satyavati.rao@gmail.com',
    address: 'MVP Colony Sector 4, Visakhapatnam',
    loyalty_points: 420,
    total_purchases: 28450,
  },
  {
    id: '55555555-5555-4555-8555-555555555502',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Venkata Ramana Murthy',
    phone: '9949123456',
    email: 'vrmurthy@yahoo.com',
    address: 'Seethammadhara, Visakhapatnam',
    loyalty_points: 310,
    total_purchases: 19200,
  },
  {
    id: '55555555-5555-4555-8555-555555555503',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Lakshmi Narayana',
    phone: '9866234567',
    email: null,
    address: 'Dwaraka Nagar 2nd Lane, Visakhapatnam',
    loyalty_points: 150,
    total_purchases: 11400,
  },
  {
    id: '55555555-5555-4555-8555-555555555504',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Anitha Reddy',
    phone: '9701345678',
    email: 'anitha.reddy@gmail.com',
    address: 'Madhurawada PM Palem, Visakhapatnam',
    loyalty_points: 560,
    total_purchases: 36900,
  },
  {
    id: '55555555-5555-4555-8555-555555555505',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Prakash Babu',
    phone: '9440456789',
    email: null,
    address: 'Gajuwaka Main Road, Visakhapatnam',
    loyalty_points: 95,
    total_purchases: 7650,
  },
  {
    id: '55555555-5555-4555-8555-555555555506',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Bhavani Prasad',
    phone: '9849567890',
    email: 'bhavani.p@outlook.com',
    address: 'Siripuram Junction, Visakhapatnam',
    loyalty_points: 240,
    total_purchases: 16800,
  },
  {
    id: '55555555-5555-4555-8555-555555555507',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Harika Varma',
    phone: '9177678901',
    email: 'harika.varma@gmail.com',
    address: 'Beach Road Pandurangapuram, Visakhapatnam',
    loyalty_points: 180,
    total_purchases: 12950,
  },
  {
    id: '55555555-5555-4555-8555-555555555508',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Narasimha Rao K',
    phone: '9390789012',
    email: null,
    address: 'NAD Kotha Road, Visakhapatnam',
    loyalty_points: 60,
    total_purchases: 4850,
  },
  {
    id: '55555555-5555-4555-8555-555555555509',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Divya Sree',
    phone: '9000890123',
    email: 'divya.sree@gmail.com',
    address: 'Waltair Uplands, Visakhapatnam',
    loyalty_points: 275,
    total_purchases: 18400,
  },
  {
    id: '55555555-5555-4555-8555-555555555510',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Kameswara Sarma',
    phone: '9490901234',
    email: 'ksarma@gmail.com',
    address: 'Akkayyapalem, Visakhapatnam',
    loyalty_points: 115,
    total_purchases: 8900,
  },
];

export const SEED_SUPPLIERS: SeedSupplier[] = [
  {
    id: '66666666-6666-4666-8666-666666666601',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Ramesh Agarwal',
    company: 'Surat Silk & Zari House',
    phone: '9825011122',
    email: 'sales@suratsilkhouse.com',
    address: 'Ring Road Textile Market, Shop 412',
    city: 'Surat',
    gstin: '24AABCS9876D1Z2',
    categories: ['Sarees', 'Kurtis', 'Accessories'],
  },
  {
    id: '66666666-6666-4666-8666-666666666602',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Mahesh Shah',
    company: 'Dadaji Readymade Distributors',
    phone: '9820122233',
    email: 'orders@dadajidist.in',
    address: 'Mulji Jetha Market, Kalbadevi',
    city: 'Mumbai',
    gstin: '27AABCD4567E1Z8',
    categories: ['Shirts', 'Kids Wear'],
  },
  {
    id: '66666666-6666-4666-8666-666666666603',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Subramanian Iyer',
    company: 'Kanchi Handloom Silks Wholesale',
    phone: '9840233344',
    email: 'kanchi@handloomsilks.in',
    address: 'Ranganathan Street, T Nagar',
    city: 'Chennai',
    gstin: '33AABCK3344F1Z1',
    categories: ['Sarees', 'Kids Wear'],
  },
  {
    id: '66666666-6666-4666-8666-666666666604',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Kiran Kumar',
    company: 'Charminar Ethnic & Footwear Hub',
    phone: '9849344455',
    email: 'kiran@charminarhub.in',
    address: 'Madina Market, Rikab Gunj',
    city: 'Hyderabad',
    gstin: '36AABCC7788G1Z9',
    categories: ['Kurtis', 'Footwear', 'Accessories'],
  },
  {
    id: '66666666-6666-4666-8666-666666666605',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Srinivasa Rao',
    company: 'Coastal Andhra Handloom Mart',
    phone: '9848455566',
    email: 'info@coastalhandloom.in',
    address: 'Besant Road, Governorpet',
    city: 'Vijayawada',
    gstin: '37AABCA1122H1Z3',
    categories: ['Sarees', 'Shirts'],
  },
  {
    id: '66666666-6666-4666-8666-666666666606',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Karthik Raja',
    company: 'Tiruppur Cotton Mills Agency',
    phone: '9894566677',
    email: 'dispatch@tiruppurcotton.in',
    address: 'Avinashi Road',
    city: 'Tiruppur',
    gstin: '33AABCT5544J1Z4',
    categories: ['Shirts', 'Kids Wear'],
  },
];

export const SEED_SALES: SeedSale[] = [
  {
    id: '77777777-7777-4777-8777-777777777701',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555501',
    invoice_number: 'SLT-2026-1001',
    subtotal: 8450,
    discount_amount: 450,
    cgst_amount: 200,
    sgst_amount: 200,
    total_amount: 8400,
    payment_mode: 'Split',
    cash_amount: 0,
    upi_amount: 5000,
    card_amount: 0,
    udhar_amount: 3400,
    is_return: false,
    original_sale_id: null,
    notes: 'Wedding purchase - balance on udhar',
    created_by: DEFAULT_OWNER_ID,
    days_ago: 0,
    hour: 10,
  },
  {
    id: '77777777-7777-4777-8777-777777777702',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555504',
    invoice_number: 'SLT-2026-1002',
    subtotal: 3398,
    discount_amount: 0,
    cgst_amount: 203.88,
    sgst_amount: 203.88,
    total_amount: 3805.76,
    payment_mode: 'UPI',
    cash_amount: 0,
    upi_amount: 3805.76,
    card_amount: 0,
    udhar_amount: 0,
    is_return: false,
    original_sale_id: null,
    notes: 'Office formal shirt & trousers',
    created_by: DEFAULT_CASHIER_ID,
    days_ago: 0,
    hour: 11,
  },
  {
    id: '77777777-7777-4777-8777-777777777703',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555502',
    invoice_number: 'SLT-2026-1003',
    subtotal: 15900,
    discount_amount: 900,
    cgst_amount: 375,
    sgst_amount: 375,
    total_amount: 15750,
    payment_mode: 'Card',
    cash_amount: 0,
    upi_amount: 0,
    card_amount: 15750,
    udhar_amount: 0,
    is_return: false,
    original_sale_id: null,
    notes: 'Kanchipuram bridal silk saree',
    created_by: DEFAULT_OWNER_ID,
    days_ago: 1,
    hour: 17,
  },
  {
    id: '77777777-7777-4777-8777-777777777704',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555503',
    invoice_number: 'SLT-2026-1004',
    subtotal: 2900,
    discount_amount: 100,
    cgst_amount: 70,
    sgst_amount: 70,
    total_amount: 2940,
    payment_mode: 'Udhar',
    cash_amount: 0,
    upi_amount: 0,
    card_amount: 0,
    udhar_amount: 2940,
    is_return: false,
    original_sale_id: null,
    notes: 'Monthly account credit',
    created_by: DEFAULT_MANAGER_ID,
    days_ago: 2,
    hour: 16,
  },
  {
    id: '77777777-7777-4777-8777-777777777705',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555506',
    invoice_number: 'SLT-2026-1005',
    subtotal: 3650,
    discount_amount: 0,
    cgst_amount: 91.25,
    sgst_amount: 91.25,
    total_amount: 3832.5,
    payment_mode: 'Cash',
    cash_amount: 3832.5,
    upi_amount: 0,
    card_amount: 0,
    udhar_amount: 0,
    is_return: false,
    original_sale_id: null,
    notes: 'Banarasi party saree',
    created_by: DEFAULT_CASHIER_ID,
    days_ago: 3,
    hour: 18,
  },
  {
    id: '77777777-7777-4777-8777-777777777706',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555505',
    invoice_number: 'SLT-2026-1006',
    subtotal: 2990,
    discount_amount: 150,
    cgst_amount: 100,
    sgst_amount: 100,
    total_amount: 3040,
    payment_mode: 'Split',
    cash_amount: 1040,
    upi_amount: 0,
    card_amount: 0,
    udhar_amount: 2000,
    is_return: false,
    original_sale_id: null,
    notes: 'Ramraj shirt & Kalamkari dupatta',
    created_by: DEFAULT_OWNER_ID,
    days_ago: 4,
    hour: 14,
  },
  {
    id: '77777777-7777-4777-8777-777777777707',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555507',
    invoice_number: 'SLT-2026-1007',
    subtotal: 4398,
    discount_amount: 200,
    cgst_amount: 251.88,
    sgst_amount: 251.88,
    total_amount: 4701.76,
    payment_mode: 'UPI',
    cash_amount: 0,
    upi_amount: 4701.76,
    card_amount: 0,
    udhar_amount: 0,
    is_return: false,
    original_sale_id: null,
    notes: 'Festive kurtis for family',
    created_by: DEFAULT_MANAGER_ID,
    days_ago: 5,
    hour: 15,
  },
  {
    id: '77777777-7777-4777-8777-777777777708',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555509',
    invoice_number: 'SLT-2026-1008',
    subtotal: 2649,
    discount_amount: 0,
    cgst_amount: 111.69,
    sgst_amount: 111.69,
    total_amount: 2872.38,
    payment_mode: 'Cash',
    cash_amount: 2872.38,
    upi_amount: 0,
    card_amount: 0,
    udhar_amount: 0,
    is_return: false,
    original_sale_id: null,
    notes: 'Kids ethnic + footwear',
    created_by: DEFAULT_CASHIER_ID,
    days_ago: 6,
    hour: 19,
  },
];

export const SEED_SALE_ITEMS: SeedSaleItem[] = [
  {
    id: '78787878-7878-4787-8787-787878787801',
    sale_id: '77777777-7777-4777-8777-777777777701',
    variant_id: '44444444-4444-4444-8444-444444444402',
    product_name: 'Uppada Pattu Bridal Saree',
    variant_info: 'Free Size / Peacock Blue',
    quantity: 1,
    unit_price: 8450,
    discount_percent: 5.33,
    gst_percent: 5,
    cgst_amount: 200,
    sgst_amount: 200,
    line_total: 8400,
  },
  {
    id: '78787878-7878-4787-8787-787878787802',
    sale_id: '77777777-7777-4777-8777-777777777702',
    variant_id: '44444444-4444-4444-8444-444444444409',
    product_name: 'Peter England Formal Linen Shirt',
    variant_info: 'M / White',
    quantity: 1,
    unit_price: 1599,
    discount_percent: 0,
    gst_percent: 12,
    cgst_amount: 95.94,
    sgst_amount: 95.94,
    line_total: 1790.88,
  },
  {
    id: '78787878-7878-4787-8787-787878787803',
    sale_id: '77777777-7777-4777-8777-777777777702',
    variant_id: '44444444-4444-4444-8444-444444444416',
    product_name: 'Raymond Stretch Formal Trouser',
    variant_info: '32 / Charcoal Grey',
    quantity: 1,
    unit_price: 1799,
    discount_percent: 0,
    gst_percent: 12,
    cgst_amount: 107.94,
    sgst_amount: 107.94,
    line_total: 2014.88,
  },
  {
    id: '78787878-7878-4787-8787-787878787804',
    sale_id: '77777777-7777-4777-8777-777777777703',
    variant_id: '44444444-4444-4444-8444-444444444404',
    product_name: 'Kanchipuram Pure Silk Saree',
    variant_info: 'Free Size / Mustard Gold',
    quantity: 1,
    unit_price: 15900,
    discount_percent: 5.66,
    gst_percent: 5,
    cgst_amount: 375,
    sgst_amount: 375,
    line_total: 15750,
  },
  {
    id: '78787878-7878-4787-8787-787878787805',
    sale_id: '77777777-7777-4777-8777-777777777704',
    variant_id: '44444444-4444-4444-8444-444444444405',
    product_name: 'Mangalagiri Cotton Handloom Saree',
    variant_info: 'Free Size / Sea Green',
    quantity: 2,
    unit_price: 1450,
    discount_percent: 3.45,
    gst_percent: 5,
    cgst_amount: 70,
    sgst_amount: 70,
    line_total: 2940,
  },
  {
    id: '78787878-7878-4787-8787-787878787806',
    sale_id: '77777777-7777-4777-8777-777777777705',
    variant_id: '44444444-4444-4444-8444-444444444407',
    product_name: 'Banarasi Georgette Party Saree',
    variant_info: 'Free Size / Emerald Wine',
    quantity: 1,
    unit_price: 3650,
    discount_percent: 0,
    gst_percent: 5,
    cgst_amount: 91.25,
    sgst_amount: 91.25,
    line_total: 3832.5,
  },
  {
    id: '78787878-7878-4787-8787-787878787807',
    sale_id: '77777777-7777-4777-8777-777777777706',
    variant_id: '44444444-4444-4444-8444-444444444412',
    product_name: 'Ramraj Pure Cotton Checks Shirt',
    variant_info: 'L / Ivory Checks',
    quantity: 2,
    unit_price: 995,
    discount_percent: 5,
    gst_percent: 5,
    cgst_amount: 47.26,
    sgst_amount: 47.26,
    line_total: 1985.02,
  },
  {
    id: '78787878-7878-4787-8787-787878787808',
    sale_id: '77777777-7777-4777-8777-777777777706',
    variant_id: '44444444-4444-4444-8444-444444444429',
    product_name: 'Kalamkari Pure Silk Dupatta',
    variant_info: 'Free Size / Mustard & Black',
    quantity: 1,
    unit_price: 1000,
    discount_percent: 5,
    gst_percent: 5,
    cgst_amount: 52.74,
    sgst_amount: 52.74,
    line_total: 1054.98,
  },
  {
    id: '78787878-7878-4787-8787-787878787809',
    sale_id: '77777777-7777-4777-8777-777777777707',
    variant_id: '44444444-4444-4444-8444-444444444419',
    product_name: 'Biba Anarkali Embroidered Kurti',
    variant_info: 'M / Rani Pink',
    quantity: 2,
    unit_price: 2199,
    discount_percent: 4.55,
    gst_percent: 12,
    cgst_amount: 251.88,
    sgst_amount: 251.88,
    line_total: 4701.76,
  },
  {
    id: '78787878-7878-4787-8787-787878787810',
    sale_id: '77777777-7777-4777-8777-777777777708',
    variant_id: '44444444-4444-4444-8444-444444444425',
    product_name: 'Girls Pattu Pavadai Set',
    variant_info: '4-5Y / Parrot Green',
    quantity: 1,
    unit_price: 1350,
    discount_percent: 0,
    gst_percent: 5,
    cgst_amount: 33.75,
    sgst_amount: 33.75,
    line_total: 1417.5,
  },
  {
    id: '78787878-7878-4787-8787-787878787811',
    sale_id: '77777777-7777-4777-8777-777777777708',
    variant_id: '44444444-4444-4444-8444-444444444428',
    product_name: 'Metro Kolhapuri Ethnic Wedge',
    variant_info: 'UK 6 / Antique Gold',
    quantity: 1,
    unit_price: 1299,
    discount_percent: 0,
    gst_percent: 12,
    cgst_amount: 77.94,
    sgst_amount: 77.94,
    line_total: 1454.88,
  },
];

export const SEED_UDHAR_TRANSACTIONS: SeedUdharTransaction[] = [
  {
    id: '81818181-8181-4818-8818-818181818101',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555501',
    sale_id: null,
    type: 'credit',
    amount: 2500,
    balance_after: 2500,
    notes: 'Previous festival saree balance',
    days_ago: 12,
  },
  {
    id: '81818181-8181-4818-8818-818181818102',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555501',
    sale_id: null,
    type: 'payment',
    amount: 1000,
    balance_after: 1500,
    notes: 'Part UPI settlement',
    days_ago: 7,
  },
  {
    id: '81818181-8181-4818-8818-818181818103',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555501',
    sale_id: '77777777-7777-4777-8777-777777777701',
    type: 'credit',
    amount: 3400,
    balance_after: 4900,
    notes: 'Uppada Pattu split bill credit',
    days_ago: 0,
  },
  {
    id: '81818181-8181-4818-8818-818181818104',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555503',
    sale_id: '77777777-7777-4777-8777-777777777704',
    type: 'credit',
    amount: 2940,
    balance_after: 2940,
    notes: 'Mangalagiri sarees on credit',
    days_ago: 2,
  },
  {
    id: '81818181-8181-4818-8818-818181818105',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555505',
    sale_id: '77777777-7777-4777-8777-777777777706',
    type: 'credit',
    amount: 2000,
    balance_after: 2000,
    notes: 'Shirt & dupatta udhar balance',
    days_ago: 4,
  },
  {
    id: '81818181-8181-4818-8818-818181818106',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555508',
    sale_id: null,
    type: 'credit',
    amount: 1850,
    balance_after: 1850,
    notes: 'Formal trouser credit',
    days_ago: 10,
  },
  {
    id: '81818181-8181-4818-8818-818181818107',
    shop_id: DEFAULT_SHOP_ID,
    customer_id: '55555555-5555-4555-8555-555555555510',
    sale_id: null,
    type: 'credit',
    amount: 1200,
    balance_after: 1200,
    notes: 'Festival cotton shirts balance',
    days_ago: 9,
  },
];

export const SEED_PURCHASES: SeedPurchase[] = [
  {
    id: '82828282-8282-4828-8828-828282828201',
    shop_id: DEFAULT_SHOP_ID,
    supplier_id: '66666666-6666-4666-8666-666666666603',
    po_number: 'PO-SLT-2026-041',
    total_amount: 84000,
    status: 'received',
    notes: 'Wedding Silk Restock',
    received_days_ago: 10,
  },
];

export const SEED_PURCHASE_ITEMS: SeedPurchaseItem[] = [
  {
    id: '83838383-8383-4838-8838-838383838301',
    purchase_id: '82828282-8282-4828-8828-828282828201',
    variant_id: '44444444-4444-4444-8444-444444444401',
    quantity: 6,
    cost_price: 6200,
    received_qty: 6,
  },
  {
    id: '83838383-8383-4838-8838-838383838302',
    purchase_id: '82828282-8282-4828-8828-828282828201',
    variant_id: '44444444-4444-4444-8444-444444444403',
    quantity: 4,
    cost_price: 11700,
    received_qty: 4,
  },
];

export const SEED_TAILORING_JOBS: SeedTailoringJob[] = [
  {
    id: '84848484-8484-4848-8848-848484848401',
    shop_id: DEFAULT_SHOP_ID,
    sale_id: '77777777-7777-4777-8777-777777777701',
    customer_id: '55555555-5555-4555-8555-555555555501',
    job_type: 'fall-pico',
    description: 'Saree fall stitching and zig-zag pico with matching silk thread',
    tailor_name: 'Master Appa Rao',
    charges: 250,
    due_days_offset: 1,
    status: 'Pending',
    notes: 'Customer requested urgent delivery before evening',
  },
  {
    id: '84848484-8484-4848-8848-848484848402',
    shop_id: DEFAULT_SHOP_ID,
    sale_id: '77777777-7777-4777-8777-777777777702',
    customer_id: '55555555-5555-4555-8555-555555555504',
    job_type: 'hemming',
    description: 'Trouser length alteration to 39.5 inches',
    tailor_name: 'Tailor Satyam',
    charges: 120,
    due_days_offset: 0,
    status: 'Ready',
    notes: 'Pressed and packed at counter',
  },
  {
    id: '84848484-8484-4848-8848-848484848403',
    shop_id: DEFAULT_SHOP_ID,
    sale_id: '77777777-7777-4777-8777-777777777703',
    customer_id: '55555555-5555-4555-8555-555555555502',
    job_type: 'maggam',
    description: 'Bridal blouse maggam zardosi border work',
    tailor_name: 'Vijaya Maggam Boutique',
    charges: 1800,
    due_days_offset: 4,
    status: 'Pending',
    notes: 'Design ref #MK-14 with peacock motif',
  },
  {
    id: '84848484-8484-4848-8848-848484848404',
    shop_id: DEFAULT_SHOP_ID,
    sale_id: '77777777-7777-4777-8777-777777777707',
    customer_id: '55555555-5555-4555-8555-555555555507',
    job_type: 'fitting',
    description: 'Anarkali waist & sleeve fitting',
    tailor_name: 'Master Appa Rao',
    charges: 180,
    due_days_offset: -1,
    status: 'Delivered',
    notes: 'Picked up by customer',
  },
];

export const SEED_EXPENSES: SeedExpense[] = [
  {
    id: '85858585-8585-4858-8858-858585858501',
    shop_id: DEFAULT_SHOP_ID,
    category: 'chai_snacks',
    description: 'Evening tea & biscuits for staff and bridal customers',
    amount: 180,
    payment_mode: 'Cash',
    created_by: DEFAULT_CASHIER_ID,
    days_ago: 0,
  },
  {
    id: '85858585-8585-4858-8858-858585858502',
    shop_id: DEFAULT_SHOP_ID,
    category: 'transport',
    description: 'RTC Complex parcel auto & porter charges for Surat bale',
    amount: 450,
    payment_mode: 'Cash',
    created_by: DEFAULT_MANAGER_ID,
    days_ago: 1,
  },
  {
    id: '85858585-8585-4858-8858-858585858503',
    shop_id: DEFAULT_SHOP_ID,
    category: 'electricity',
    description: 'APEPDCL showroom monthly power bill',
    amount: 4850,
    payment_mode: 'UPI',
    created_by: DEFAULT_OWNER_ID,
    days_ago: 3,
  },
  {
    id: '85858585-8585-4858-8858-858585858504',
    shop_id: DEFAULT_SHOP_ID,
    category: 'staff_advance',
    description: 'Festival advance to Raju Naidu',
    amount: 2000,
    payment_mode: 'Cash',
    created_by: DEFAULT_OWNER_ID,
    days_ago: 4,
  },
  {
    id: '85858585-8585-4858-8858-858585858505',
    shop_id: DEFAULT_SHOP_ID,
    category: 'tailoring',
    description: 'Bulk fall-pico thread & lining cloth purchase',
    amount: 620,
    payment_mode: 'Cash',
    created_by: DEFAULT_MANAGER_ID,
    days_ago: 5,
  },
];

export const SEED_AUTOMATION_RULES: SeedAutomationRule[] = [
  {
    id: '86868686-8686-4868-8868-868686868601',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Daily Low Stock Silk & Shirt Alert',
    type: 'low_stock_alert',
    is_enabled: true,
    config: { threshold_override: null, notify_whatsapp: true, time: '09:30' },
    last_run_days_ago: 1,
  },
  {
    id: '86868686-8686-4868-8868-868686868602',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Nightly EOD Cash & UPI Summary',
    type: 'eod_summary',
    is_enabled: true,
    config: { send_at: '21:30', include_expenses: true, recipient: '9848112233' },
    last_run_days_ago: 1,
  },
  {
    id: '86868686-8686-4868-8868-868686868603',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Weekly Udhar Payment Reminder',
    type: 'udhar_reminder',
    is_enabled: true,
    config: { min_balance: 1000, grace_days: 7, channel: 'whatsapp' },
    last_run_days_ago: 3,
  },
  {
    id: '86868686-8686-4868-8868-868686868604',
    shop_id: DEFAULT_SHOP_ID,
    name: 'Dead Size Clearance Discount Suggestion',
    type: 'dead_size_clearance',
    is_enabled: false,
    config: { unsold_days: 45, suggested_discount: 15 },
    last_run_days_ago: null,
  },
];

export const SEED_VOICE_AUDIT_LOGS: SeedVoiceAuditLog[] = [
  {
    id: '87878787-8787-4878-8878-878787878701',
    shop_id: DEFAULT_SHOP_ID,
    user_id: DEFAULT_OWNER_ID,
    transcript: 'Add 180 rupees chai snacks expense in cash',
    intent: 'log_expense',
    action_type: 'create_expense',
    action_data: { category: 'chai_snacks', amount: 180, payment_mode: 'Cash' },
    was_confirmed: true,
    days_ago: 0,
  },
];

export function isoDaysOffset(daysOffset: number, hour = 12): string {
  const now = new Date();
  const dt = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysOffset,
    Math.min(hour, daysOffset === 0 ? now.getHours() : hour),
    daysOffset === 0 ? Math.max(0, now.getMinutes() - 5) : 15,
    0,
    0
  );
  return dt.toISOString();
}

export function dateOnlyOffset(daysOffset: number): string {
  const now = new Date();
  const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysOffset);
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
