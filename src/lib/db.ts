import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import type {
  Category,
  Coupon,
  DmcColor,
  DifficultyLevel,
  Order,
  OrderItem,
  Product,
  ProductFile,
  ProductImage,
  Review,
  User,
} from "./types";
import { hashPassword } from "./security";
import { SEED_CATEGORIES, SEED_COUPONS, SEED_PRODUCTS, SEED_REVIEWS } from "./catalog-data";
import { generateAllPatternPdfFiles } from "./pdf-generator";

declare global {
  // eslint-disable-next-line no-var
  var __crosslabDb: DatabaseSync | undefined;
  // eslint-disable-next-line no-var
  var __crosslabSeedPromise: Promise<void> | undefined;
}

function getDbPath(): string {
  const configured = process.env.DATABASE_PATH || "./data/crosslab.db";
  return path.resolve(process.cwd(), configured);
}

function createSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'admin')),
      avatar_url TEXT,
      bio TEXT,
      preferred_aida INTEGER NOT NULL DEFAULT 14,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      icon_type TEXT NOT NULL DEFAULT 'heart',
      image_url TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      category_id INTEGER NOT NULL,
      short_description TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      price_cents INTEGER NOT NULL,
      compare_at_price_cents INTEGER,
      stitch_width INTEGER NOT NULL DEFAULT 80,
      stitch_height INTEGER NOT NULL DEFAULT 80,
      color_count INTEGER NOT NULL DEFAULT 6,
      difficulty TEXT NOT NULL DEFAULT 'Beginner',
      fabric_recommendation TEXT NOT NULL DEFAULT '14 ct white Aida',
      dmc_colors_json TEXT NOT NULL DEFAULT '[]',
      included_files_summary TEXT NOT NULL DEFAULT '4 PDF files: Color Chart, B&W Chart, Pattern Keeper, DMC Guide',
      images_json TEXT NOT NULL DEFAULT '[]',
      tags_json TEXT NOT NULL DEFAULT '[]',
      rating_avg REAL NOT NULL DEFAULT 5.0,
      review_count INTEGER NOT NULL DEFAULT 0,
      sales_count INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_bestseller INTEGER NOT NULL DEFAULT 0,
      is_new_arrival INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS product_files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      display_name TEXT NOT NULL,
      file_kind TEXT NOT NULL DEFAULT 'color_chart',
      storage_key TEXT NOT NULL,
      file_size_bytes INTEGER NOT NULL DEFAULT 0,
      page_count INTEGER NOT NULL DEFAULT 1,
      mime_type TEXT NOT NULL DEFAULT 'application/pdf',
      download_label TEXT NOT NULL DEFAULT 'PDF Pattern',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wishlists (
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      session_key TEXT,
      product_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_user_product ON cart_items(user_id, product_id) WHERE user_id IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_session_product ON cart_items(session_key, product_id) WHERE session_key IS NOT NULL;

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE COLLATE NOCASE,
      description TEXT NOT NULL DEFAULT '',
      discount_type TEXT NOT NULL CHECK(discount_type IN ('percent', 'fixed')),
      discount_value INTEGER NOT NULL,
      min_order_cents INTEGER NOT NULL DEFAULT 0,
      max_uses INTEGER,
      used_count INTEGER NOT NULL DEFAULT 0,
      starts_at TEXT,
      expires_at TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      customer_email TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      subtotal_cents INTEGER NOT NULL,
      discount_cents INTEGER NOT NULL DEFAULT 0,
      total_cents INTEGER NOT NULL,
      coupon_code TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'paid', 'failed', 'refunded')),
      payment_provider TEXT NOT NULL DEFAULT 'demo_instant',
      payment_intent_id TEXT,
      stripe_session_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      paid_at TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_title_snapshot TEXT NOT NULL,
      product_image_snapshot TEXT NOT NULL,
      unit_price_cents INTEGER NOT NULL,
      download_count INTEGER NOT NULL DEFAULT 0,
      last_downloaded_at TEXT,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS download_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      order_item_id INTEGER NOT NULL,
      product_file_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      ip_address TEXT,
      downloaded_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_file_id) REFERENCES product_files(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      user_id INTEGER,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      is_verified_purchase INTEGER NOT NULL DEFAULT 0,
      is_approved INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      source TEXT NOT NULL DEFAULT 'homepage',
      subscribed_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'unread',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

export function getDb(): DatabaseSync {
  if (!global.__crosslabDb) {
    const dbPath = getDbPath();
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const db = new DatabaseSync(dbPath);
    createSchema(db);
    global.__crosslabDb = db;
  }
  return global.__crosslabDb;
}

export async function ensureSeeded(): Promise<void> {
  if (!global.__crosslabSeedPromise) {
    global.__crosslabSeedPromise = (async () => {
      const db = getDb();
      const catCountRow = db.prepare("SELECT COUNT(*) as cnt FROM categories").get() as { cnt: number };
      if (Number(catCountRow?.cnt || 0) === 0) {
        const insertCat = db.prepare(
          `INSERT OR IGNORE INTO categories (name, slug, description, icon_type, image_url, sort_order, is_featured)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        );
        for (const c of SEED_CATEGORIES) {
          insertCat.run(c.name, c.slug, c.description, c.icon_type, c.image_url, c.sort_order, c.is_featured);
        }
      }

      // Seed admin & sample customer accounts
      const adminExists = db.prepare("SELECT id FROM users WHERE email = ?").get("admin@crosslab.com");
      if (!adminExists) {
        db.prepare(
          "INSERT INTO users (name, email, password_hash, role, bio, preferred_aida) VALUES (?, ?, ?, 'admin', ?, 16)"
        ).run(
          "CrossLab Studio",
          "admin@crosslab.com",
          hashPassword("Admin123!"),
          "Founder & lead pattern designer at CrossLab."
        );
      }

      let customerRow = db.prepare("SELECT id FROM users WHERE email = ?").get("sarah@crosslab.com") as
        | { id: number }
        | undefined;
      if (!customerRow) {
        const res = db
          .prepare(
            "INSERT INTO users (name, email, password_hash, role, bio, preferred_aida) VALUES (?, ?, ?, 'customer', ?, 14)"
          )
          .run(
            "Sarah Bennett",
            "sarah@crosslab.com",
            hashPassword("Stitch123!"),
            "Weekend stitcher who loves cozy cottages and woodland animals."
          );
        customerRow = { id: Number(res.lastInsertRowid) };
      }

      // Seed a couple extra customers for rich admin analytics
      const extraCustomers = [
        ["Emily Roberts", "emily@example.com"],
        ["Hannah Miller", "hannah@example.com"],
        ["Claire Thompson", "claire@example.com"],
        ["Sofia Laurent", "sofia@example.com"],
      ];
      const extraUserIds: number[] = [];
      for (const [name, email] of extraCustomers) {
        let u = db.prepare("SELECT id FROM users WHERE email = ?").get(email) as { id: number } | undefined;
        if (!u) {
          const r = db
            .prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'customer')")
            .run(name, email, hashPassword("Stitch123!"));
          u = { id: Number(r.lastInsertRowid) };
        }
        extraUserIds.push(u.id);
      }

      // Seed products & generate REAL multi-file PDF patterns on disk
      const prodCountRow = db.prepare("SELECT COUNT(*) as cnt FROM products").get() as { cnt: number };
      if (Number(prodCountRow?.cnt || 0) === 0) {
        const insertProduct = db.prepare(`
          INSERT INTO products (
            title, slug, category_id, short_description, description, price_cents, compare_at_price_cents,
            stitch_width, stitch_height, color_count, difficulty, fabric_recommendation,
            dmc_colors_json, included_files_summary, images_json, tags_json,
            rating_avg, review_count, sales_count, is_featured, is_bestseller, is_new_arrival, is_active
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        `);
        const insertFile = db.prepare(`
          INSERT INTO product_files (
            product_id, display_name, file_kind, storage_key, file_size_bytes, page_count, mime_type, download_label, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        for (const p of SEED_PRODUCTS) {
          const cat = db.prepare("SELECT id, name FROM categories WHERE slug = ?").get(p.category_slug) as {
            id: number;
            name: string;
          };
          if (!cat) continue;
          const res = insertProduct.run(
            p.title,
            p.slug,
            cat.id,
            p.short_description,
            p.description,
            p.price_cents,
            p.compare_at_price_cents,
            p.stitch_width,
            p.stitch_height,
            p.dmc_colors.length,
            p.difficulty,
            p.fabric_recommendation,
            JSON.stringify(p.dmc_colors),
            p.included_files_summary,
            JSON.stringify(p.images),
            JSON.stringify(p.tags),
            p.rating_avg,
            p.review_count,
            p.sales_count,
            p.is_featured ? 1 : 0,
            p.is_bestseller ? 1 : 0,
            p.is_new_arrival ? 1 : 0
          );
          const productId = Number(res.lastInsertRowid);
          const files = await generateAllPatternPdfFiles({
            slug: p.slug,
            title: p.title,
            categoryName: cat.name,
            shortDescription: p.short_description,
            stitchWidth: p.stitch_width,
            stitchHeight: p.stitch_height,
            difficulty: p.difficulty,
            fabricRecommendation: p.fabric_recommendation,
            dmcColors: p.dmc_colors,
          });
          for (const f of files) {
            insertFile.run(
              productId,
              f.displayName,
              f.fileKind,
              f.storageKey,
              f.fileSizeBytes,
              f.pageCount,
              f.mimeType,
              f.downloadLabel,
              f.sortOrder
            );
          }
        }
      }

      // Seed reviews
      const revCount = db.prepare("SELECT COUNT(*) as cnt FROM reviews").get() as { cnt: number };
      if (Number(revCount?.cnt || 0) === 0) {
        const insertRev = db.prepare(
          `INSERT INTO reviews (product_id, author_name, rating, title, body, is_verified_purchase, is_approved)
           VALUES (?, ?, ?, ?, ?, ?, 1)`
        );
        for (const r of SEED_REVIEWS) {
          const prod = db.prepare("SELECT id FROM products WHERE slug = ?").get(r.product_slug) as
            | { id: number }
            | undefined;
          if (!prod) continue;
          insertRev.run(prod.id, r.author_name, r.rating, r.title, r.body, r.is_verified_purchase);
        }
      }

      // Seed coupons
      const coupCount = db.prepare("SELECT COUNT(*) as cnt FROM coupons").get() as { cnt: number };
      if (Number(coupCount?.cnt || 0) === 0) {
        const insertCoup = db.prepare(
          `INSERT OR IGNORE INTO coupons (code, description, discount_type, discount_value, min_order_cents, max_uses, expires_at, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        );
        for (const c of SEED_COUPONS) {
          insertCoup.run(
            c.code,
            c.description,
            c.discount_type,
            c.discount_value,
            c.min_order_cents,
            c.max_uses,
            c.expires_at,
            c.is_active
          );
        }
      }

      // Seed realistic historical orders (so Sarah has ready downloads + Admin analytics chart looks gorgeous!)
      const orderCount = db.prepare("SELECT COUNT(*) as cnt FROM orders").get() as { cnt: number };
      if (Number(orderCount?.cnt || 0) === 0) {
        const sampleOrders: Array<{
          order_number: string;
          user_id: number;
          name: string;
          email: string;
          slugs: string[];
          daysAgo: number;
          coupon?: string;
          discountCents?: number;
        }> = [
          {
            order_number: "CL-2026-1001",
            user_id: customerRow.id,
            name: "Sarah Bennett",
            email: "sarah@crosslab.com",
            slugs: ["classic-christmas-tree", "storybook-cozy-cottage"],
            daysAgo: 2,
            coupon: "WELCOME10",
            discountCents: 130,
          },
          {
            order_number: "CL-2026-1002",
            user_id: extraUserIds[0],
            name: "Emily Roberts",
            email: "emily@example.com",
            slugs: ["burgundy-blush-floral-wreath", "botanical-crimson-heart"],
            daysAgo: 6,
          },
          {
            order_number: "CL-2026-1003",
            user_id: extraUserIds[1],
            name: "Hannah Miller",
            email: "hannah@example.com",
            slugs: ["cute-woodland-fox", "cheerful-winter-snowman", "little-red-nosed-reindeer"],
            daysAgo: 12,
            coupon: "STITCH15",
            discountCents: 225,
          },
          {
            order_number: "CL-2026-1004",
            user_id: extraUserIds[2],
            name: "Claire Thompson",
            email: "claire@example.com",
            slugs: ["four-seasons-mini-collection"],
            daysAgo: 22,
          },
          {
            order_number: "CL-2026-1005",
            user_id: extraUserIds[3],
            name: "Sofia Laurent",
            email: "sofia@example.com",
            slugs: ["storybook-cozy-cottage", "woodland-hedgehog-berries", "holiday-penguin-santa-hat"],
            daysAgo: 35,
          },
          {
            order_number: "CL-2026-1006",
            user_id: extraUserIds[0],
            name: "Emily Roberts",
            email: "emily@example.com",
            slugs: ["sweet-baby-nursery-sampler", "cozy-pumpkin-harvest-trio"],
            daysAgo: 48,
          },
          {
            order_number: "CL-2026-1007",
            user_id: extraUserIds[1],
            name: "Hannah Miller",
            email: "hannah@example.com",
            slugs: ["classic-christmas-tree", "cute-woodland-fox"],
            daysAgo: 65,
          },
          {
            order_number: "CL-2026-1008",
            user_id: extraUserIds[2],
            name: "Claire Thompson",
            email: "claire@example.com",
            slugs: ["burgundy-blush-floral-wreath", "four-seasons-mini-collection"],
            daysAgo: 88,
          },
        ];

        const insertOrder = db.prepare(`
          INSERT INTO orders (
            order_number, user_id, customer_email, customer_name, subtotal_cents, discount_cents, total_cents,
            coupon_code, status, payment_provider, payment_intent_id, created_at, paid_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'paid', 'demo_instant', ?, ?, ?)
        `);
        const insertItem = db.prepare(`
          INSERT INTO order_items (
            order_id, product_id, product_title_snapshot, product_image_snapshot, unit_price_cents, download_count
          ) VALUES (?, ?, ?, ?, ?, ?)
        `);

        for (const o of sampleOrders) {
          const prods = o.slugs
            .map(
              (s) =>
                db
                  .prepare("SELECT id, title, price_cents, images_json FROM products WHERE slug = ?")
                  .get(s) as { id: number; title: string; price_cents: number; images_json: string } | undefined
            )
            .filter(Boolean) as { id: number; title: string; price_cents: number; images_json: string }[];
          if (prods.length === 0) continue;
          const subtotal = prods.reduce((sum, p) => sum + Number(p.price_cents), 0);
          const disc = o.discountCents || 0;
          const total = Math.max(0, subtotal - disc);
          const date = new Date(Date.now() - o.daysAgo * 86400000).toISOString();
          const res = insertOrder.run(
            o.order_number,
            o.user_id,
            o.email,
            o.name,
            subtotal,
            disc,
            total,
            o.coupon || null,
            `pi_seed_${o.order_number}`,
            date,
            date
          );
          const orderId = Number(res.lastInsertRowid);
          for (const p of prods) {
            const imgs = JSON.parse(p.images_json || "[]") as ProductImage[];
            insertItem.run(orderId, p.id, p.title, imgs[0]?.url || "/images/hoop-flatlay.jpg", p.price_cents, 1);
          }
        }
      }

      // Seed newsletter & wishlist sample for Sarah
      db.prepare("INSERT OR IGNORE INTO newsletter_subscribers (email, source) VALUES (?, 'seed')").run(
        "sarah@crosslab.com"
      );
      const favProd = db.prepare("SELECT id FROM products WHERE slug = 'burgundy-blush-floral-wreath'").get() as
        | { id: number }
        | undefined;
      if (favProd) {
        db.prepare("INSERT OR IGNORE INTO wishlists (user_id, product_id) VALUES (?, ?)").run(
          customerRow.id,
          favProd.id
        );
      }
    })();
  }
  await global.__crosslabSeedPromise;
}

export function mapProductRow(row: Record<string, unknown>, files?: ProductFile[]): Product {
  const safeParse = <T>(val: unknown, fallback: T): T => {
    try {
      return typeof val === "string" ? (JSON.parse(val) as T) : fallback;
    } catch {
      return fallback;
    }
  };
  return {
    id: Number(row.id),
    title: String(row.title),
    slug: String(row.slug),
    category_id: Number(row.category_id),
    category_name: row.category_name ? String(row.category_name) : undefined,
    category_slug: row.category_slug ? String(row.category_slug) : undefined,
    short_description: String(row.short_description || ""),
    description: String(row.description || ""),
    price_cents: Number(row.price_cents),
    compare_at_price_cents: row.compare_at_price_cents != null ? Number(row.compare_at_price_cents) : null,
    stitch_width: Number(row.stitch_width),
    stitch_height: Number(row.stitch_height),
    color_count: Number(row.color_count),
    difficulty: String(row.difficulty || "Beginner") as DifficultyLevel,
    fabric_recommendation: String(row.fabric_recommendation || "14 ct white Aida"),
    dmc_colors: safeParse<DmcColor[]>(row.dmc_colors_json, []),
    included_files_summary: String(row.included_files_summary || ""),
    images: safeParse<ProductImage[]>(row.images_json, []),
    tags: safeParse<string[]>(row.tags_json, []),
    rating_avg: Number(row.rating_avg || 5),
    review_count: Number(row.review_count || 0),
    sales_count: Number(row.sales_count || 0),
    is_featured: Boolean(row.is_featured),
    is_bestseller: Boolean(row.is_bestseller),
    is_new_arrival: Boolean(row.is_new_arrival),
    is_active: Boolean(row.is_active),
    files,
    created_at: String(row.created_at || ""),
    updated_at: String(row.updated_at || ""),
  };
}

export function mapCategoryRow(row: Record<string, unknown>): Category {
  return {
    id: Number(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description || ""),
    icon_type: String(row.icon_type || "heart"),
    image_url: row.image_url ? String(row.image_url) : null,
    sort_order: Number(row.sort_order || 0),
    is_featured: Number(row.is_featured || 0),
    product_count: row.product_count != null ? Number(row.product_count) : undefined,
  };
}

export function mapReviewRow(row: Record<string, unknown>): Review {
  return {
    id: Number(row.id),
    product_id: Number(row.product_id),
    product_title: row.product_title ? String(row.product_title) : undefined,
    product_slug: row.product_slug ? String(row.product_slug) : undefined,
    user_id: row.user_id != null ? Number(row.user_id) : null,
    author_name: String(row.author_name),
    rating: Number(row.rating),
    title: String(row.title),
    body: String(row.body),
    is_verified_purchase: Boolean(row.is_verified_purchase),
    is_approved: Boolean(row.is_approved),
    created_at: String(row.created_at || ""),
  };
}

export function mapCouponRow(row: Record<string, unknown>): Coupon {
  return {
    id: Number(row.id),
    code: String(row.code),
    description: String(row.description || ""),
    discount_type: row.discount_type === "fixed" ? "fixed" : "percent",
    discount_value: Number(row.discount_value),
    min_order_cents: Number(row.min_order_cents || 0),
    max_uses: row.max_uses != null ? Number(row.max_uses) : null,
    used_count: Number(row.used_count || 0),
    starts_at: row.starts_at ? String(row.starts_at) : null,
    expires_at: row.expires_at ? String(row.expires_at) : null,
    is_active: Boolean(row.is_active),
    created_at: String(row.created_at || ""),
  };
}

export function mapUserRow(row: Record<string, unknown>): User {
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    role: row.role === "admin" ? "admin" : "customer",
    avatar_url: row.avatar_url ? String(row.avatar_url) : null,
    bio: row.bio ? String(row.bio) : null,
    preferred_aida: Number(row.preferred_aida || 14),
    created_at: String(row.created_at || ""),
  };
}

export function mapOrderRow(row: Record<string, unknown>, items?: OrderItem[]): Order {
  return {
    id: Number(row.id),
    order_number: String(row.order_number),
    user_id: Number(row.user_id),
    customer_email: String(row.customer_email),
    customer_name: String(row.customer_name),
    subtotal_cents: Number(row.subtotal_cents),
    discount_cents: Number(row.discount_cents || 0),
    total_cents: Number(row.total_cents),
    coupon_code: row.coupon_code ? String(row.coupon_code) : null,
    status: String(row.status) as Order["status"],
    payment_provider: row.payment_provider === "stripe" ? "stripe" : "demo_instant",
    payment_intent_id: row.payment_intent_id ? String(row.payment_intent_id) : null,
    stripe_session_id: row.stripe_session_id ? String(row.stripe_session_id) : null,
    created_at: String(row.created_at || ""),
    paid_at: row.paid_at ? String(row.paid_at) : null,
    items,
  };
}

export function mapProductFileRow(row: Record<string, unknown>): ProductFile {
  return {
    id: Number(row.id),
    product_id: Number(row.product_id),
    display_name: String(row.display_name),
    file_kind: String(row.file_kind) as ProductFile["file_kind"],
    storage_key: String(row.storage_key),
    file_size_bytes: Number(row.file_size_bytes || 0),
    page_count: Number(row.page_count || 1),
    mime_type: String(row.mime_type || "application/pdf"),
    download_label: String(row.download_label || "PDF Pattern"),
    sort_order: Number(row.sort_order || 0),
    created_at: String(row.created_at || ""),
  };
}
