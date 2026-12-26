import {
  ensureSeeded,
  getDb,
  mapCategoryRow,
  mapOrderRow,
  mapProductFileRow,
  mapProductRow,
  mapReviewRow,
} from "./db";
import type { Category, Order, OrderItem, Product, ProductFile, Review } from "./types";

export interface ProductQueryOptions {
  categorySlug?: string;
  search?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  difficulty?: string;
  featured?: boolean;
  bestseller?: boolean;
  newArrival?: boolean;
  onSale?: boolean;
  sort?: "featured" | "popular" | "newest" | "price_asc" | "price_desc" | "rating";
  page?: number;
  limit?: number;
  includeInactive?: boolean;
}

export async function getCategories(): Promise<Category[]> {
  await ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT c.*, COUNT(p.id) as product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name ASC`
    )
    .all();
  return rows.map(mapCategoryRow);
}

export async function getProducts(opts: ProductQueryOptions = {}): Promise<{
  products: Product[];
  total: number;
  page: number;
  totalPages: number;
}> {
  await ensureSeeded();
  const db = getDb();
  const where: string[] = [];
  const params: Array<string | number | null> = [];

  if (!opts.includeInactive) {
    where.push("p.is_active = 1");
  }
  if (opts.categorySlug && opts.categorySlug !== "all") {
    where.push("c.slug = ?");
    params.push(opts.categorySlug);
  }
  if (opts.search && opts.search.trim()) {
    const q = `%${opts.search.trim()}%`;
    where.push("(p.title LIKE ? OR p.short_description LIKE ? OR p.tags_json LIKE ? OR c.name LIKE ?)");
    params.push(q, q, q, q);
  }
  if (typeof opts.minPriceCents === "number" && opts.minPriceCents > 0) {
    where.push("p.price_cents >= ?");
    params.push(opts.minPriceCents);
  }
  if (typeof opts.maxPriceCents === "number" && opts.maxPriceCents > 0) {
    where.push("p.price_cents <= ?");
    params.push(opts.maxPriceCents);
  }
  if (opts.difficulty && opts.difficulty !== "all") {
    where.push("p.difficulty = ?");
    params.push(opts.difficulty);
  }
  if (opts.featured) where.push("p.is_featured = 1");
  if (opts.bestseller) where.push("p.is_bestseller = 1");
  if (opts.newArrival) where.push("p.is_new_arrival = 1");
  if (opts.onSale) where.push("p.compare_at_price_cents IS NOT NULL AND p.compare_at_price_cents > p.price_cents");

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  let orderSql = "p.is_featured DESC, p.sales_count DESC, p.id DESC";
  switch (opts.sort) {
    case "popular":
      orderSql = "p.sales_count DESC, p.review_count DESC";
      break;
    case "newest":
      orderSql = "p.is_new_arrival DESC, p.created_at DESC, p.id DESC";
      break;
    case "price_asc":
      orderSql = "p.price_cents ASC, p.id DESC";
      break;
    case "price_desc":
      orderSql = "p.price_cents DESC, p.id DESC";
      break;
    case "rating":
      orderSql = "p.rating_avg DESC, p.review_count DESC";
      break;
    default:
      break;
  }

  const limit = Math.max(1, Math.min(48, opts.limit || 12));
  const page = Math.max(1, opts.page || 1);
  const offset = (page - 1) * limit;

  const countRow = db
    .prepare(
      `SELECT COUNT(*) as total
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${whereSql}`
    )
    .get(...params) as { total: number };
  const total = Number(countRow?.total || 0);

  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${whereSql}
       ORDER BY ${orderSql}
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  return {
    products: rows.map((r) => mapProductRow(r)),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  await ensureSeeded();
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ?`
    )
    .get(slug);
  if (!row) return null;
  const fileRows = db
    .prepare("SELECT * FROM product_files WHERE product_id = ? ORDER BY sort_order ASC, id ASC")
    .all(Number(row.id));
  return mapProductRow(row, fileRows.map(mapProductFileRow));
}

export async function getProductFiles(productId: number): Promise<ProductFile[]> {
  await ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM product_files WHERE product_id = ? ORDER BY sort_order ASC, id ASC")
    .all(productId);
  return rows.map(mapProductFileRow);
}

export async function getProductReviews(productId: number): Promise<Review[]> {
  await ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT r.*, p.title as product_title, p.slug as product_slug
       FROM reviews r
       JOIN products p ON p.id = r.product_id
       WHERE r.product_id = ? AND r.is_approved = 1
       ORDER BY r.created_at DESC, r.id DESC`
    )
    .all(productId);
  return rows.map(mapReviewRow);
}

export async function getFeaturedReviews(limit = 6): Promise<Review[]> {
  await ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT r.*, p.title as product_title, p.slug as product_slug
       FROM reviews r
       JOIN products p ON p.id = r.product_id
       WHERE r.is_approved = 1
       ORDER BY r.rating DESC, r.created_at DESC
       LIMIT ?`
    )
    .all(limit);
  return rows.map(mapReviewRow);
}

export async function getOrderWithItems(orderNumber: string): Promise<Order | null> {
  await ensureSeeded();
  const db = getDb();
  const row = db.prepare("SELECT * FROM orders WHERE order_number = ?").get(orderNumber);
  if (!row) return null;
  const itemRows = db
    .prepare(
      `SELECT oi.*, p.slug as product_slug
       FROM order_items oi
       LEFT JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ?
       ORDER BY oi.id ASC`
    )
    .all(Number(row.id));

  const items: OrderItem[] = itemRows.map((ir) => {
    const prodId = Number(ir.product_id);
    const files = db
      .prepare("SELECT * FROM product_files WHERE product_id = ? ORDER BY sort_order ASC, id ASC")
      .all(prodId)
      .map(mapProductFileRow);
    return {
      id: Number(ir.id),
      order_id: Number(ir.order_id),
      product_id: prodId,
      product_slug: ir.product_slug ? String(ir.product_slug) : undefined,
      product_title_snapshot: String(ir.product_title_snapshot),
      product_image_snapshot: String(ir.product_image_snapshot),
      unit_price_cents: Number(ir.unit_price_cents),
      download_count: Number(ir.download_count || 0),
      last_downloaded_at: ir.last_downloaded_at ? String(ir.last_downloaded_at) : null,
      files: row.status === "paid" ? files : [],
    };
  });

  return mapOrderRow(row, items);
}

export async function getUserOrders(userId: number): Promise<Order[]> {
  await ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC")
    .all(userId);
  const results: Order[] = [];
  for (const r of rows) {
    const itemRows = db
      .prepare(
        `SELECT oi.*, p.slug as product_slug
         FROM order_items oi
         LEFT JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = ?`
      )
      .all(Number(r.id));
    const items: OrderItem[] = itemRows.map((ir) => {
      const files =
        r.status === "paid"
          ? db
              .prepare("SELECT * FROM product_files WHERE product_id = ? ORDER BY sort_order ASC, id ASC")
              .all(Number(ir.product_id))
              .map(mapProductFileRow)
          : [];
      return {
        id: Number(ir.id),
        order_id: Number(ir.order_id),
        product_id: Number(ir.product_id),
        product_slug: ir.product_slug ? String(ir.product_slug) : undefined,
        product_title_snapshot: String(ir.product_title_snapshot),
        product_image_snapshot: String(ir.product_image_snapshot),
        unit_price_cents: Number(ir.unit_price_cents),
        download_count: Number(ir.download_count || 0),
        last_downloaded_at: ir.last_downloaded_at ? String(ir.last_downloaded_at) : null,
        files,
      };
    });
    results.push(mapOrderRow(r, items));
  }
  return results;
}

export async function getUserWishlistIds(userId: number): Promise<number[]> {
  await ensureSeeded();
  const db = getDb();
  const rows = db.prepare("SELECT product_id FROM wishlists WHERE user_id = ?").all(userId);
  return rows.map((r) => Number(r.product_id));
}

export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const ts = Date.now().toString().slice(-3);
  return `CL-${year}-${rand}${ts}`;
}

export function validateCouponCode(
  code: string,
  subtotalCents: number
): { valid: boolean; message: string; discountCents: number; code: string | null } {
  const trimmed = code.trim().toUpperCase();
  if (!trimmed) return { valid: false, message: "Enter a promo code.", discountCents: 0, code: null };
  const db = getDb();
  const c = db.prepare("SELECT * FROM coupons WHERE UPPER(code) = ?").get(trimmed);
  if (!c || !c.is_active) {
    return { valid: false, message: "Invalid or inactive promo code.", discountCents: 0, code: null };
  }
  if (c.expires_at && new Date(String(c.expires_at)).getTime() < Date.now()) {
    return { valid: false, message: "This promo code has expired.", discountCents: 0, code: null };
  }
  if (c.max_uses != null && Number(c.used_count) >= Number(c.max_uses)) {
    return { valid: false, message: "This promo code has reached its usage limit.", discountCents: 0, code: null };
  }
  if (subtotalCents < Number(c.min_order_cents || 0)) {
    return {
      valid: false,
      message: `Minimum order of $${(Number(c.min_order_cents) / 100).toFixed(2)} required for ${trimmed}.`,
      discountCents: 0,
      code: null,
    };
  }
  let discount = 0;
  if (c.discount_type === "percent") {
    discount = Math.round((subtotalCents * Number(c.discount_value)) / 100);
  } else {
    discount = Math.min(subtotalCents, Number(c.discount_value));
  }
  return {
    valid: true,
    message: `Applied ${trimmed}: ${c.description || "Discount applied"}`,
    discountCents: discount,
    code: String(c.code),
  };
}
