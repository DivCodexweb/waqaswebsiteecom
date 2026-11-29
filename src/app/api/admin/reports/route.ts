import { NextRequest, NextResponse } from "next/server";
import { and, asc, desc, eq, gte, lte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  orders,
  orderItems,
  products,
  categories,
  subcategories,
} from "@/db/schema";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const startDate = (searchParams.get("startDate") || "").trim();
    const endDate = (searchParams.get("endDate") || "").trim();
    const categoryId = Number(searchParams.get("categoryId")) || 0;
    const subcategoryId = Number(searchParams.get("subcategoryId")) || 0;
    const productId = Number(searchParams.get("productId")) || 0;
    const statusFilter = (searchParams.get("status") || "all").trim();
    const lowStockThreshold = Math.max(
      0,
      Number(searchParams.get("threshold") ?? 10)
    );

    // 1. Dropdown Metadata (Categories, Subcategories, Products)
    const [allCategories, allSubcategories, allProducts] = await Promise.all([
      db.select().from(categories).orderBy(asc(categories.title)),
      db.select().from(subcategories).orderBy(asc(subcategories.title)),
      db.select().from(products).orderBy(asc(products.title)),
    ]);

    const categoryMap = new Map<number, string>();
    allCategories.forEach((c) => categoryMap.set(c.id, c.title));

    const subcategoryMap = new Map<number, string>();
    allSubcategories.forEach((s) => subcategoryMap.set(s.id, s.title));

    // 2. Dynamic Filters for Orders + OrderItems Report
    const conditions = [];

    if (startDate) {
      conditions.push(gte(orders.createdAt, `${startDate}T00:00:00.000Z`));
    }
    if (endDate) {
      conditions.push(lte(orders.createdAt, `${endDate}T23:59:59.999Z`));
    }
    if (statusFilter && statusFilter !== "all") {
      conditions.push(eq(orders.status, statusFilter));
    }
    if (productId > 0) {
      conditions.push(eq(orderItems.productId, productId));
    }
    if (categoryId > 0) {
      conditions.push(eq(products.categoriesId, categoryId));
    }
    if (subcategoryId > 0) {
      conditions.push(eq(products.subcategoryId, subcategoryId));
    }

    const reportRows = await db
      .select({
        orderItemId: orderItems.id,
        orderId: orders.id,
        orderDate: orders.createdAt,
        orderStatus: orders.status,
        customerFirstName: orders.firstName,
        customerLastName: orders.lastName,
        customerPhone: orders.phone,
        productId: orderItems.productId,
        productTitle: orderItems.title,
        unitPrice: orderItems.price,
        quantity: orderItems.quantity,
        selectedAttributes: orderItems.selectedAttributes,
        categoryId: products.categoriesId,
        subcategoryId: products.subcategoryId,
        purchasePrice: products.purchasePrice,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .leftJoin(products, eq(orderItems.productId, products.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(orders.id));

    const uniqueOrderIds = new Set<number>();
    let totalUnitsSold = 0;
    let totalRevenue = 0;
    let totalEstimatedCost = 0;

    const formattedOrderReport = reportRows.map((row) => {
      uniqueOrderIds.add(row.orderId);
      const qty = Number(row.quantity) || 0;
      const lineRevenue = (Number(row.unitPrice) || 0) * qty;
      const lineCost = (Number(row.purchasePrice) || 0) * qty;

      totalUnitsSold += qty;
      totalRevenue += lineRevenue;
      totalEstimatedCost += lineCost;

      return {
        ...row,
        categoryName: row.categoryId
          ? categoryMap.get(row.categoryId) || "Uncategorized"
          : "Uncategorized",
        subcategoryName: row.subcategoryId
          ? subcategoryMap.get(row.subcategoryId) || "—"
          : "—",
        lineTotal: lineRevenue,
      };
    });

    // 3. Low Stock Report (Total Stock - Ordered Non-Cancelled Qty)
    const orderedTotals = await db
      .select({
        productId: orderItems.productId,
        orderedQty: sql<number>`coalesce(sum(${orderItems.quantity}), 0)`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(ne(orders.status, "cancelled"))
      .groupBy(orderItems.productId);

    const orderedQtyMap = new Map<number, number>();
    orderedTotals.forEach((r) =>
      orderedQtyMap.set(Number(r.productId), Number(r.orderedQty) || 0)
    );

    const lowStockProducts = allProducts
      .map((prod) => {
        const totalStock = Number(prod.stock) || 0;
        const orderedQty = orderedQtyMap.get(prod.id) || 0;
        const remainingStock = Math.max(0, totalStock - orderedQty);

        return {
          id: prod.id,
          title: prod.title,
          sku: prod.sku,
          brandName: prod.brandName,
          categoryId: prod.categoriesId,
          subcategoryId: prod.subcategoryId,
          categoryName: prod.categoriesId
            ? categoryMap.get(prod.categoriesId) || "Uncategorized"
            : "Uncategorized",
          subcategoryName: prod.subcategoryId
            ? subcategoryMap.get(prod.subcategoryId) || "—"
            : "—",
          price: prod.price,
          totalStock,
          orderedQty,
          remainingStock,
          minPurchaseQty: prod.minPurchaseQty,
        };
      })
      .filter((p) => {
        if (categoryId > 0 && p.categoryId !== categoryId) return false;
        if (subcategoryId > 0 && p.subcategoryId !== subcategoryId) return false;
        return p.remainingStock <= lowStockThreshold;
      })
      .sort((a, b) => a.remainingStock - b.remainingStock);

    return NextResponse.json(
      {
        filtersData: {
          categories: allCategories,
          subcategories: allSubcategories,
          products: allProducts.map((p) => ({
            id: p.id,
            title: p.title,
            categoriesId: p.categoriesId,
            subcategoryId: p.subcategoryId,
          })),
        },
        ordersReport: {
          summary: {
            totalOrders: uniqueOrderIds.size,
            totalLineItems: formattedOrderReport.length,
            totalUnitsSold,
            totalRevenue,
            estimatedProfit: totalRevenue - totalEstimatedCost,
          },
          rows: formattedOrderReport,
        },
        lowStockReport: {
          threshold: lowStockThreshold,
          totalLowStockCount: lowStockProducts.length,
          outOfStockCount: lowStockProducts.filter((p) => p.remainingStock === 0)
            .length,
          rows: lowStockProducts,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Admin Reports GET Error:", error);
    return NextResponse.json(
      { error: "Reports generate karne mein masla aaya." },
      { status: 500 }
    );
  }
}