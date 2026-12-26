import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded, getDb } from "@/lib/db";
import { getStripeClient } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  const stripe = getStripeClient();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !webhookSecret) {
    return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 400 });
  }

  const sig = req.headers.get("stripe-signature");
  if (!sig) {
    return NextResponse.json({ error: "Missing stripe-signature header." }, { status: 400 });
  }

  const rawBody = await req.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  await ensureSeeded();
  const db = getDb();

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const orderNumber = session.metadata?.order_number;
    const userId = session.metadata?.user_id ? Number(session.metadata.user_id) : null;
    if (orderNumber) {
      const order = db.prepare("SELECT * FROM orders WHERE order_number = ?").get(orderNumber);
      if (order && order.status !== "paid") {
        db.prepare(
          "UPDATE orders SET status = 'paid', payment_intent_id = ?, paid_at = datetime('now') WHERE id = ?"
        ).run(String(session.payment_intent || ""), Number(order.id));
        const items = db
          .prepare("SELECT product_id FROM order_items WHERE order_id = ?")
          .all(Number(order.id)) as { product_id: number }[];
        for (const item of items) {
          db.prepare("UPDATE products SET sales_count = sales_count + 1 WHERE id = ?").run(item.product_id);
        }
        if (order.coupon_code) {
          db.prepare("UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = ?").run(
            String(order.coupon_code)
          );
        }
        if (userId) {
          db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(userId);
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}
