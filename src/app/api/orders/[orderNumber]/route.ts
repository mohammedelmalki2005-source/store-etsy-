import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getOrderWithItems } from "@/lib/queries";

export async function GET(_req: NextRequest, context: { params: Promise<{ orderNumber: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { orderNumber } = await context.params;
  const order = await getOrderWithItems(orderNumber);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.user_id !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json({ order });
}
