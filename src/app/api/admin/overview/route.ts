import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded, getDb } from "@/lib/db";

export async function GET() {
  try {
    await requireAdmin();
    await ensureSeeded();
    const db = getDb();

    const kpiRow = db
      .prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN status = 'paid' THEN total_cents ELSE 0 END), 0) as revenue_cents,
           COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_orders,
           COUNT(*) as total_orders
         FROM orders`
      )
      .get() as { revenue_cents: number; paid_orders: number; total_orders: number };

    const productCount = Number(
      (db.prepare("SELECT COUNT(*) as cnt FROM products WHERE is_active = 1").get() as { cnt: number }).cnt
    );
    const customerCount = Number(
      (db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'customer'").get() as { cnt: number }).cnt
    );
    const downloadCount = Number(
      (db.prepare("SELECT COUNT(*) as cnt FROM download_logs").get() as { cnt: number }).cnt
    );
    const newsletterCount = Number(
      (db.prepare("SELECT COUNT(*) as cnt FROM newsletter_subscribers").get() as { cnt: number }).cnt
    );

    const avgOrderCents =
      Number(kpiRow.paid_orders) > 0
        ? Math.round(Number(kpiRow.revenue_cents) / Number(kpiRow.paid_orders))
        : 0;

    // Revenue by category
    const categoryRevenue = db
      .prepare(
        `SELECT c.name, COALESCE(SUM(oi.unit_price_cents), 0) as revenue_cents, COUNT(oi.id) as units
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id
         LEFT JOIN order_items oi ON oi.product_id = p.id
         LEFT JOIN orders o ON o.id = oi.order_id AND o.status = 'paid'
         GROUP BY c.id
         ORDER BY revenue_cents DESC`
      )
      .all()
      .map((r) => ({
        name: String(r.name),
        revenue: +(Number(r.revenue_cents) / 100).toFixed(2),
        units: Number(r.units),
      }));

    // Sales by month (last 6 months based on real orders)
    const monthlyRows = db
      .prepare(
        `SELECT strftime('%Y-%m', created_at) as ym,
                COALESCE(SUM(CASE WHEN status = 'paid' THEN total_cents ELSE 0 END), 0) as revenue_cents,
                COUNT(CASE WHEN status = 'paid' THEN 1 END) as orders
         FROM orders
         GROUP BY ym
         ORDER BY ym ASC`
      )
      .all();

    const monthlySales = monthlyRows.map((r) => ({
      month: String(r.ym),
      revenue: +(Number(r.revenue_cents) / 100).toFixed(2),
      orders: Number(r.orders),
    }));

    const topProducts = db
      .prepare(
        `SELECT p.id, p.title, p.slug, p.price_cents, p.sales_count, p.rating_avg, p.images_json, c.name as category_name
         FROM products p
         JOIN categories c ON c.id = p.category_id
         ORDER BY p.sales_count DESC
         LIMIT 5`
      )
      .all()
      .map((r) => {
        const imgs = JSON.parse(String(r.images_json || "[]")) as Array<{ url: string }>;
        return {
          id: Number(r.id),
          title: String(r.title),
          slug: String(r.slug),
          price_cents: Number(r.price_cents),
          sales_count: Number(r.sales_count),
          rating_avg: Number(r.rating_avg),
          image: imgs[0]?.url || "/images/hoop-flatlay.jpg",
          category_name: String(r.category_name),
        };
      });

    const recentOrders = db
      .prepare(
        `SELECT order_number, customer_name, customer_email, total_cents, status, payment_provider, created_at
         FROM orders
         ORDER BY created_at DESC
         LIMIT 8`
      )
      .all()
      .map((r) => ({
        order_number: String(r.order_number),
        customer_name: String(r.customer_name),
        customer_email: String(r.customer_email),
        total_cents: Number(r.total_cents),
        status: String(r.status),
        payment_provider: String(r.payment_provider),
        created_at: String(r.created_at),
      }));

    const recentDownloads = db
      .prepare(
        `SELECT dl.id, dl.downloaded_at, u.name as user_name, pf.download_label, p.title as product_title
         FROM download_logs dl
         JOIN users u ON u.id = dl.user_id
         JOIN product_files pf ON pf.id = dl.product_file_id
         JOIN products p ON p.id = pf.product_id
         ORDER BY dl.downloaded_at DESC
         LIMIT 6`
      )
      .all()
      .map((r) => ({
        id: Number(r.id),
        downloaded_at: String(r.downloaded_at),
        user_name: String(r.user_name),
        download_label: String(r.download_label),
        product_title: String(r.product_title),
      }));

    return NextResponse.json({
      kpis: {
        revenue_cents: Number(kpiRow.revenue_cents),
        paid_orders: Number(kpiRow.paid_orders),
        total_orders: Number(kpiRow.total_orders),
        avg_order_cents: avgOrderCents,
        active_products: productCount,
        total_customers: customerCount,
        total_downloads: downloadCount,
        newsletter_subscribers: newsletterCount,
      },
      monthlySales,
      categoryRevenue,
      topProducts,
      recentOrders,
      recentDownloads,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }
    console.error("Admin overview error:", err);
    return NextResponse.json({ error: "Unable to load analytics." }, { status: 500 });
  }
}
