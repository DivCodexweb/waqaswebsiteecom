import { NextResponse } from "next/server";
import { desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, orderItems } from "@/db/schema";

export async function GET() {
  try {
    const allOrders = await db.select().from(orders).orderBy(desc(orders.id));

    const itemCounts = await db
      .select({
        orderId: orderItems.orderId,
        itemsCount: sql<number>`count(*)`,
        totalQty: sql<number>`coalesce(sum(${orderItems.quantity}), 0)`,
      })
      .from(orderItems)
      .groupBy(orderItems.orderId);

    const countMap = new Map<number, { itemsCount: number; totalQty: number }>();
    for (const row of itemCounts) {
      countMap.set(row.orderId, {
        itemsCount: Number(row.itemsCount) || 0,
        totalQty: Number(row.totalQty) || 0,
      });
    }

    const formattedOrders = allOrders.map((ord) => {
      const counts = countMap.get(ord.id) || { itemsCount: 0, totalQty: 0 };
      return {
        ...ord,
        itemsCount: counts.itemsCount,
        totalQty: counts.totalQty,
      };
    });

    return NextResponse.json({ orders: formattedOrders }, { status: 200 });
  } catch (error) {
    console.error("Admin Orders GET Error:", error);
    return NextResponse.json(
      { error: "Orders load karne mein masla aaya." },
      { status: 500 }
    );
  }
}