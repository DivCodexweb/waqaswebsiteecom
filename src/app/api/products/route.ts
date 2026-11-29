import { NextResponse } from "next/server";
import { ne, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, orderItems, orders } from "@/db/schema";

export async function GET() {
  try {
    const allProducts = await db.select().from(products);

    // Cancelled orders ke ilawa tamam orders mein har product ki total ordered quantity
    const orderedRows = await db
      .select({
        productId: orderItems.productId,
        orderedQty: sql<number>`coalesce(sum(${orderItems.quantity}), 0)`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(ne(orders.status, "cancelled"))
      .groupBy(orderItems.productId);

    const orderedMap = new Map<number, number>();
    for (const row of orderedRows) {
      orderedMap.set(Number(row.productId), Number(row.orderedQty) || 0);
    }

    const data = allProducts.map((product) => {
      const totalStock = Number(product.stock) || 0;
      const orderedQty = orderedMap.get(product.id) || 0;
      const remainingStock = Math.max(0, totalStock - orderedQty);

      return {
        ...product,
        totalStock,        // Original stock jo database mein add kiya gaya
        orderedQty,        // Orders mein jitna ja chuka hai
        stock: remainingStock, // Baki bacha hua available stock
      };
    });

    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to fetch products:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}