import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserOrders } from "@/lib/queries";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const orders = await getUserOrders(user.id);
  return NextResponse.json({ orders });
}
