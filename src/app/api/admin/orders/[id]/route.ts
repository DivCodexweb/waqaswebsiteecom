import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders, orderItems, products, attributes } from "@/db/schema";

interface IncomingOrderItem {
  id?: number;
  productId: number;
  title: string;
  price: number;
  quantity: number;
  image?: string | null;
  selectedAttributes?: string | null;
}

const ALLOWED_STATUSES = new Set([
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]);

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const orderId = Number(id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
    }

    const order = await db.select().from(orders).where(eq(orders.id, orderId)).get();
    if (!order) {
      return NextResponse.json({ error: "Order nahi mila." }, { status: 404 });
    }

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));

    const allProducts = await db.select().from(products);
    const allAttributes = await db.select().from(attributes);

    return NextResponse.json(
      {
        order: { ...order, items },
        products: allProducts,
        attributes: allAttributes,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Single Order GET Error:", error);
    return NextResponse.json(
      { error: "Order details load karne mein masla aaya." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const orderId = Number(id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
    }

    const existingOrder = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .get();

    if (!existingOrder) {
      return NextResponse.json({ error: "Order nahi mila." }, { status: 404 });
    }

    const body = await req.json();
    const { status, notes, items } = body as {
      status?: string;
      notes?: string | null;
      items?: IncomingOrderItem[];
    };

    if (status !== undefined && !ALLOWED_STATUSES.has(status)) {
      return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
    }

    let nextTotalAmount = existingOrder.totalAmount;

    if (Array.isArray(items)) {
      if (items.length === 0) {
        return NextResponse.json(
          { error: "Order mein kam az kam ek product hona zaroori hai." },
          { status: 400 }
        );
      }

      const sanitizedItems = items.map((item) => {
        const qty = Math.max(1, Number(item.quantity) || 1);
        const unitPrice = Math.max(0, Number(item.price) || 0);
        return {
          orderId,
          productId: Number(item.productId) || 0,
          title: String(item.title || "").trim() || "Product",
          price: unitPrice,
          quantity: qty,
          image: item.image || null,
          selectedAttributes: item.selectedAttributes || null,
        };
      });

      nextTotalAmount = sanitizedItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );

      await db.delete(orderItems).where(eq(orderItems.orderId, orderId));
      await db.insert(orderItems).values(sanitizedItems);
    }

    const updatedOrder = await db
      .update(orders)
      .set({
        status: status ?? existingOrder.status,
        notes: notes !== undefined ? notes : existingOrder.notes,
        totalAmount: nextTotalAmount,
      })
      .where(eq(orders.id, orderId))
      .returning();

    const updatedItems = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));

    return NextResponse.json(
      {
        message: "Order successfully update ho gaya!",
        order: {
          ...updatedOrder[0],
          items: updatedItems,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Admin Order PATCH Error:", error);
    return NextResponse.json(
      { error: "Order update karne mein masla aaya." },
      { status: 500 }
    );
  }
}