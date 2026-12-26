import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded, getDb, mapProductRow } from "@/lib/db";
import { generateOrderNumber, validateCouponCode } from "@/lib/queries";
import { getAppUrl, getStripeClient, isStripeConfigured } from "@/lib/stripe";

const checkoutSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  customerEmail: z.string().trim().email(),
  couponCode: z.string().trim().optional().nullable(),
  paymentMode: z.enum(["stripe", "demo_instant"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in or create an account to complete your purchase and unlock digital downloads." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please complete all billing details." },
        { status: 400 }
      );
    }

    const db = getDb();
    const cartRows = db
      .prepare(
        `SELECT p.*, c.name as category_name, c.slug as category_slug
         FROM cart_items ci
         JOIN products p ON p.id = ci.product_id
         JOIN categories c ON c.id = p.category_id
         WHERE ci.user_id = ? AND p.is_active = 1`
      )
      .all(user.id);

    if (cartRows.length === 0) {
      return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
    }

    const products = cartRows.map((r) => mapProductRow(r));
    const subtotalCents = products.reduce((sum, p) => sum + p.price_cents, 0);

    let appliedCode: string | null = null;
    let discountCents = 0;
    if (parsed.data.couponCode && parsed.data.couponCode.trim()) {
      const check = validateCouponCode(parsed.data.couponCode, subtotalCents);
      if (check.valid) {
        appliedCode = check.code;
        discountCents = check.discountCents;
      }
    }

    const totalCents = Math.max(0, subtotalCents - discountCents);
    const orderNumber = generateOrderNumber();
    const useStripe = isStripeConfigured() && parsed.data.paymentMode !== "demo_instant";

    const orderRes = db
      .prepare(
        `INSERT INTO orders (
          order_number, user_id, customer_email, customer_name, subtotal_cents, discount_cents, total_cents,
          coupon_code, status, payment_provider
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
      )
      .run(
        orderNumber,
        user.id,
        parsed.data.customerEmail,
        parsed.data.customerName,
        subtotalCents,
        discountCents,
        totalCents,
        appliedCode,
        useStripe ? "stripe" : "demo_instant"
      );

    const orderId = Number(orderRes.lastInsertRowid);
    const insertItem = db.prepare(
      `INSERT INTO order_items (order_id, product_id, product_title_snapshot, product_image_snapshot, unit_price_cents)
       VALUES (?, ?, ?, ?, ?)`
    );
    for (const p of products) {
      insertItem.run(orderId, p.id, p.title, p.images[0]?.url || "/images/hoop-flatlay.jpg", p.price_cents);
    }

    const origin = getAppUrl(req.nextUrl.origin);

    if (useStripe) {
      const stripe = getStripeClient()!;
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: parsed.data.customerEmail,
        line_items: products.map((p) => ({
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: p.price_cents,
            product_data: {
              name: `${p.title} (Digital PDF Pattern)`,
              description: p.short_description.slice(0, 140),
            },
          },
        })),
        metadata: {
          order_id: String(orderId),
          order_number: orderNumber,
          user_id: String(user.id),
        },
        success_url: `${origin}/orders/${orderNumber}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/checkout?canceled=1`,
      });
      db.prepare("UPDATE orders SET stripe_session_id = ? WHERE id = ?").run(session.id, orderId);
      return NextResponse.json({
        mode: "stripe",
        checkoutUrl: session.url,
        orderNumber,
      });
    }

    // Instant Test Checkout completion (for environments without a live Stripe secret key)
    const now = new Date().toISOString();
    const fakePi = `pi_test_${orderNumber}`;
    db.prepare(
      "UPDATE orders SET status = 'paid', payment_intent_id = ?, paid_at = ? WHERE id = ?"
    ).run(fakePi, now, orderId);

    for (const p of products) {
      db.prepare("UPDATE products SET sales_count = sales_count + 1 WHERE id = ?").run(p.id);
    }
    if (appliedCode) {
      db.prepare("UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = ?").run(appliedCode);
    }
    db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(user.id);

    return NextResponse.json({
      mode: "demo_instant",
      orderNumber,
      redirectUrl: `/orders/${orderNumber}?ready=1`,
    });
  } catch (err) {
    console.error("Checkout error:", err);
    return NextResponse.json({ error: "Unable to process checkout right now." }, { status: 500 });
  }
}
