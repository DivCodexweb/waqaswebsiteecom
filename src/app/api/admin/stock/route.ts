import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";

interface StockUpdatePayloadItem {
  id: number;
  addStock?: number;
  stock?: number;
  minPurchaseQty?: number;
}

export async function GET() {
  try {
    const rows = await db
      .select({
        id: products.id,
        title: products.title,
        sku: products.sku,
        brandName: products.brandName,
        price: products.price,
        discountedPrice: products.discountedPrice,
        purchasePrice: products.purchasePrice,
        stock: products.stock,
        minPurchaseQty: products.minPurchaseQty,
        imgs: products.imgs,
      })
      .from(products)
      .orderBy(asc(products.id));

    return NextResponse.json({ products: rows }, { status: 200 });
  } catch (error) {
    console.error("Product Stock GET Error:", error);
    return NextResponse.json(
      { error: "Products stock load karne mein masla aaya." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const updates: StockUpdatePayloadItem[] = Array.isArray(body?.updates)
      ? body.updates
      : body?.id
      ? [body]
      : [];

    if (updates.length === 0) {
      return NextResponse.json(
        { error: "Kam az kam ek product ki quantity update bhejein." },
        { status: 400 }
      );
    }

    const updatedRows = [];

    for (const item of updates) {
      const productId = Number(item.id);
      if (!Number.isInteger(productId) || productId <= 0) {
        continue;
      }

      const existing = await db
        .select()
        .from(products)
        .where(eq(products.id, productId))
        .get();

      if (!existing) {
        continue;
      }

      const currentStock = Number(existing.stock) || 0;
      const addedQty = Number(item.addStock) || 0;

      let nextStock =
        item.stock !== undefined
          ? Math.max(0, Math.floor(Number(item.stock) || 0))
          : currentStock;

      if (addedQty !== 0) {
        nextStock = Math.max(0, nextStock + Math.floor(addedQty));
      }

      const nextMinQty =
        item.minPurchaseQty !== undefined
          ? Math.max(1, Math.floor(Number(item.minPurchaseQty) || 1))
          : existing.minPurchaseQty;

      const [saved] = await db
        .update(products)
        .set({
          stock: nextStock,
          minPurchaseQty: nextMinQty,
        })
        .where(eq(products.id, productId))
        .returning();

      if (saved) {
        updatedRows.push(saved);
      }
    }

    return NextResponse.json(
      {
        message: "Product quantity successfully update ho gayi!",
        updated: updatedRows,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Product Stock PATCH Error:", error);
    return NextResponse.json(
      { error: "Stock update karne mein masla aaya." },
      { status: 500 }
    );
  }
}