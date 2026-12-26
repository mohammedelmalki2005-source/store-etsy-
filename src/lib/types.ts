export type UserRole = "customer" | "admin";

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  avatar_url: string | null;
  bio: string | null;
  preferred_aida: number;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  icon_type: string;
  image_url: string | null;
  sort_order: number;
  is_featured: number;
  product_count?: number;
}

export interface DmcColor {
  code: string;
  name: string;
  hex: string;
  skeins: number;
  symbol: string;
}

export interface ProductImage {
  url: string;
  alt: string;
  caption?: string;
}

export type DifficultyLevel = "Beginner" | "Easy" | "Intermediate" | "Advanced";

export interface ProductFile {
  id: number;
  product_id: number;
  display_name: string;
  file_kind: "color_chart" | "bw_chart" | "pattern_keeper" | "guide" | "bundle";
  storage_key: string;
  file_size_bytes: number;
  page_count: number;
  mime_type: string;
  download_label: string;
  sort_order: number;
  created_at: string;
}

export interface Product {
  id: number;
  title: string;
  slug: string;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  short_description: string;
  description: string;
  price_cents: number;
  compare_at_price_cents: number | null;
  stitch_width: number;
  stitch_height: number;
  color_count: number;
  difficulty: DifficultyLevel;
  fabric_recommendation: string;
  dmc_colors: DmcColor[];
  included_files_summary: string;
  images: ProductImage[];
  tags: string[];
  rating_avg: number;
  review_count: number;
  sales_count: number;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new_arrival: boolean;
  is_active: boolean;
  files?: ProductFile[];
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: number;
  product_id: number;
  product_title?: string;
  product_slug?: string;
  user_id: number | null;
  author_name: string;
  rating: number;
  title: string;
  body: string;
  is_verified_purchase: boolean;
  is_approved: boolean;
  created_at: string;
}

export interface Coupon {
  id: number;
  code: string;
  description: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_cents: number;
  max_uses: number | null;
  used_count: number;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_slug?: string;
  product_title_snapshot: string;
  product_image_snapshot: string;
  unit_price_cents: number;
  download_count: number;
  last_downloaded_at: string | null;
  files?: ProductFile[];
}

export interface Order {
  id: number;
  order_number: string;
  user_id: number;
  customer_email: string;
  customer_name: string;
  subtotal_cents: number;
  discount_cents: number;
  total_cents: number;
  coupon_code: string | null;
  status: "pending" | "paid" | "failed" | "refunded";
  payment_provider: "stripe" | "demo_instant";
  payment_intent_id: string | null;
  stripe_session_id: string | null;
  created_at: string;
  paid_at: string | null;
  items?: OrderItem[];
}
