import { NextResponse } from "next/server";
import { desc, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  users,
  categories,
  subcategories,
  products,
  orders,
  orderItems,
  hunttome,
  brands,
  sliders,
  images,
  offerimages,
  feedbacks,
  blog,
  sociallink,
  attributes,
  testimonials,
  menus,
} from "@/db/schema";

export async function GET() {
  try {
    const [
      allUsers,
      allCategories,
      allSubcategories,
      allProducts,
      allOrders,
      allOrderItems,
      allHuntToMe,
      allBrands,
      allSliders,
      allImages,
      allOfferImages,
      allFeedbacks,
      allBlogs,
      allSocialLinks,
      allAttributes,
      allTestimonials,
      allMenus,
    ] = await Promise.all([
      db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          phone: users.phone,
          role: users.role,
        })
        .from(users)
        .orderBy(desc(users.id)),
      db.select().from(categories).orderBy(desc(categories.id)),
      db.select().from(subcategories).orderBy(desc(subcategories.id)),
      db.select().from(products).orderBy(desc(products.id)),
      db.select().from(orders).orderBy(desc(orders.id)),
      db.select().from(orderItems).orderBy(desc(orderItems.id)),
      db.select().from(hunttome).orderBy(desc(hunttome.id)),
      db.select().from(brands).orderBy(desc(brands.id)),
      db.select().from(sliders).orderBy(desc(sliders.id)),
      db.select().from(images).orderBy(desc(images.id)),
      db.select().from(offerimages).orderBy(desc(offerimages.id)),
      db.select().from(feedbacks).orderBy(desc(feedbacks.id)),
      db.select().from(blog).orderBy(desc(blog.id)),
      db.select().from(sociallink).orderBy(desc(sociallink.id)),
      db.select().from(attributes).orderBy(desc(attributes.id)),
      db.select().from(testimonials).orderBy(desc(testimonials.id)),
      db.select().from(menus).orderBy(desc(menus.id)),
    ]);

    // Ordered quantity per product (excluding cancelled orders)
    const activeOrderedRows = await db
      .select({
        productId: orderItems.productId,
        orderedQty: sql<number>`coalesce(sum(${orderItems.quantity}), 0)`,
      })
      .from(orderItems)
      .innerJoin(orders, sql`${orderItems.orderId} = ${orders.id}`)
      .where(ne(orders.status, "cancelled"))
      .groupBy(orderItems.productId);

    const orderedQtyMap = new Map<number, number>();
    for (const r of activeOrderedRows) {
      orderedQtyMap.set(Number(r.productId), Number(r.orderedQty) || 0);
    }

    const productCostMap = new Map<number, number>();
    let activeProductsCount = 0;
    let inactiveProductsCount = 0;

    const enrichedProducts = allProducts.map((p) => {
      productCostMap.set(p.id, Number(p.purchasePrice) || 0);
      const addedStock = Number(p.stock) || 0;
      const orderedQty = orderedQtyMap.get(p.id) || 0;
      const availableStock = Math.max(0, addedStock - orderedQty);

      if (availableStock > 0) {
        activeProductsCount += 1;
      } else {
        inactiveProductsCount += 1;
      }

      return {
        ...p,
        addedStock,
        orderedQty,
        availableStock,
        statusLabel: availableStock > 0 ? "Active" : "Inactive",
      };
    });

    // Order status-wise counts
    const orderStatusCounts: Record<string, number> = {
      pending: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };

    for (const ord of allOrders) {
      const st = (ord.status || "pending").toLowerCase();
      orderStatusCounts[st] = (orderStatusCounts[st] || 0) + 1;
    }

    // Sales, Revenue & Estimated Profit (non-cancelled order items)
    const orderStatusMap = new Map<number, string>();
    for (const ord of allOrders) {
      orderStatusMap.set(ord.id, (ord.status || "pending").toLowerCase());
    }

    let totalUnitsSold = 0;
    let totalRevenue = 0;
    let totalCost = 0;

    for (const item of allOrderItems) {
      const st = orderStatusMap.get(item.orderId) || "pending";
      if (st === "cancelled") continue;

      const qty = Number(item.quantity) || 0;
      const unitPrice = Number(item.price) || 0;
      const unitCost = productCostMap.get(item.productId) ?? 0;

      totalUnitsSold += qty;
      totalRevenue += unitPrice * qty;
      totalCost += unitCost * qty;
    }

    const estimatedProfit = totalRevenue - totalCost;

    // Hunt-to-me status counts
    const huntStatusCounts: Record<string, number> = {
      pending: 0,
      processing: 0,
      completed: 0,
    };
    for (const h of allHuntToMe) {
      const st = (h.status || "pending").toLowerCase();
      huntStatusCounts[st] = (huntStatusCounts[st] || 0) + 1;
    }

    // User role counts
    const adminUsersCount = allUsers.filter((u) => u.role === "admin").length;
    const customerUsersCount = allUsers.filter((u) => u.role !== "admin").length;

    const tableData: Record<string, { label: string; count: number; rows: any[] }> = {
      products: { label: "Products", count: enrichedProducts.length, rows: enrichedProducts },
      categories: { label: "Categories", count: allCategories.length, rows: allCategories },
      subcategories: { label: "Subcategories", count: allSubcategories.length, rows: allSubcategories },
      orders: { label: "Orders", count: allOrders.length, rows: allOrders },
      orderItems: { label: "Order Items", count: allOrderItems.length, rows: allOrderItems },
      hunttome: { label: "Hunt To Me", count: allHuntToMe.length, rows: allHuntToMe },
      users: { label: "Users", count: allUsers.length, rows: allUsers },
      brands: { label: "Brands", count: allBrands.length, rows: allBrands },
      sliders: { label: "Sliders", count: allSliders.length, rows: allSliders },
      images: { label: "Images", count: allImages.length, rows: allImages },
      offerimages: { label: "Offer Images", count: allOfferImages.length, rows: allOfferImages },
      feedbacks: { label: "Feedbacks", count: allFeedbacks.length, rows: allFeedbacks },
      blog: { label: "Blog", count: allBlogs.length, rows: allBlogs },
      sociallink: { label: "Social Links", count: allSocialLinks.length, rows: allSocialLinks },
      attributes: { label: "Attributes", count: allAttributes.length, rows: allAttributes },
      testimonials: { label: "Testimonials", count: allTestimonials.length, rows: allTestimonials },
      menus: { label: "Menus", count: allMenus.length, rows: allMenus },
    };

    return NextResponse.json(
      {
        summary: {
          products: {
            total: allProducts.length,
            active: activeProductsCount,
            inactive: inactiveProductsCount,
          },
          categories: {
            total: allCategories.length,
            subcategoriesTotal: allSubcategories.length,
          },
          orders: {
            total: allOrders.length,
            byStatus: orderStatusCounts,
          },
          sales: {
            totalUnitsSold,
            totalRevenue,
            totalCost,
            estimatedProfit,
          },
          hunttome: {
            total: allHuntToMe.length,
            byStatus: huntStatusCounts,
          },
          users: {
            total: allUsers.length,
            admins: adminUsersCount,
            customers: customerUsersCount,
          },
        },
        tables: tableData,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Admin Dashboard GET Error:", error);
    return NextResponse.json(
      { error: "Dashboard data load karne mein masla aaya." },
      { status: 500 }
    );
  }
}