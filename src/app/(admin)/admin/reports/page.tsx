"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";

interface CategoryOption {
  id: number;
  title: string;
}

interface SubcategoryOption {
  id: number;
  title: string;
  categoryId: number;
}

interface ProductOption {
  id: number;
  title: string;
  categoriesId: number | null;
  subcategoryId: number | null;
}

interface OrderReportRow {
  orderItemId: number;
  orderId: number;
  orderDate: string;
  orderStatus: string;
  customerFirstName: string;
  customerLastName: string;
  customerPhone: string;
  productId: number;
  productTitle: string;
  unitPrice: number;
  quantity: number;
  selectedAttributes: string | null;
  categoryName: string;
  subcategoryName: string;
  lineTotal: number;
}

interface LowStockRow {
  id: number;
  title: string;
  sku: string | null;
  brandName: string | null;
  categoryName: string;
  subcategoryName: string;
  price: number;
  totalStock: number;
  orderedQty: number;
  remainingStock: number;
}

export default function AdminReportsPage() {
  const [activeTab, setActiveTab] = useState<"orders" | "low-stock">("orders");

  // Dropdown options
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [subcategories, setSubcategories] = useState<SubcategoryOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);

  // Filters
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>("");
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [orderStatus, setOrderStatus] = useState<string>("all");
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(10);

  // Report Results
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [orderSummary, setOrderSummary] = useState({
    totalOrders: 0,
    totalLineItems: 0,
    totalUnitsSold: 0,
    totalRevenue: 0,
    estimatedProfit: 0,
  });
  const [orderRows, setOrderRows] = useState<OrderReportRow[]>([]);

  const [lowStockSummary, setLowStockSummary] = useState({
    totalLowStockCount: 0,
    outOfStockCount: 0,
  });
  const [lowStockRows, setLowStockRows] = useState<LowStockRow[]>([]);

  // Selected category ke mutabiq subcategories filter karein
  const filteredSubcategories = useMemo(() => {
    if (!selectedCategory) return subcategories;
    return subcategories.filter(
      (s) => String(s.categoryId) === selectedCategory
    );
  }, [subcategories, selectedCategory]);

  // Selected category / subcategory ke mutabiq products filter karein
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCategory && String(p.categoriesId) !== selectedCategory) {
        return false;
      }
      if (
        selectedSubcategory &&
        String(p.subcategoryId) !== selectedSubcategory
      ) {
        return false;
      }
      return true;
    });
  }, [products, selectedCategory, selectedSubcategory]);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (selectedCategory) params.set("categoryId", selectedCategory);
      if (selectedSubcategory) params.set("subcategoryId", selectedSubcategory);
      if (selectedProduct) params.set("productId", selectedProduct);
      if (orderStatus && orderStatus !== "all") params.set("status", orderStatus);
      params.set("threshold", String(lowStockThreshold));

      const res = await fetch(`/api/admin/reports?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Report load nahi ho saki.");
      }

      setCategories(data.filtersData?.categories || []);
      setSubcategories(data.filtersData?.subcategories || []);
      setProducts(data.filtersData?.products || []);

      setOrderSummary(
        data.ordersReport?.summary || {
          totalOrders: 0,
          totalLineItems: 0,
          totalUnitsSold: 0,
          totalRevenue: 0,
          estimatedProfit: 0,
        }
      );
      setOrderRows(data.ordersReport?.rows || []);

      setLowStockSummary({
        totalLowStockCount: data.lowStockReport?.totalLowStockCount || 0,
        outOfStockCount: data.lowStockReport?.outOfStockCount || 0,
      });
      setLowStockRows(data.lowStockReport?.rows || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [
    startDate,
    endDate,
    selectedCategory,
    selectedSubcategory,
    selectedProduct,
    orderStatus,
    lowStockThreshold,
  ]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleResetFilters = () => {
    setStartDate("");
    setEndDate("");
    setSelectedCategory("");
    setSelectedSubcategory("");
    setSelectedProduct("");
    setOrderStatus("all");
    setLowStockThreshold(10);
  };

  // CSV Export Helper
  const downloadCSV = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers, ...rows]
        .map((r) =>
          r.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")
        )
        .join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportOrdersCSV = () => {
    downloadCSV(
      `orders-report-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Order ID",
        "Date",
        "Customer",
        "Phone",
        "Status",
        "Product",
        "Category",
        "Subcategory",
        "Unit Price",
        "Quantity",
        "Line Total",
      ],
      orderRows.map((r) => [
        r.orderId,
        new Date(r.orderDate).toLocaleDateString(),
        `${r.customerFirstName} ${r.customerLastName}`,
        r.customerPhone,
        r.orderStatus,
        r.productTitle,
        r.categoryName,
        r.subcategoryName,
        r.unitPrice,
        r.quantity,
        r.lineTotal,
      ])
    );
  };

  const handleExportLowStockCSV = () => {
    downloadCSV(
      `low-stock-report-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Product ID",
        "Product Title",
        "SKU",
        "Category",
        "Subcategory",
        "Price",
        "Total Added Stock",
        "Ordered Qty",
        "Remaining Stock",
      ],
      lowStockRows.map((r) => [
        r.id,
        r.title,
        r.sku || "",
        r.categoryName,
        r.subcategoryName,
        r.price,
        r.totalStock,
        r.orderedQty,
        r.remainingStock,
      ])
    );
  };

  return (
    <div className="min-h-screen bg-[#f3f4f6] py-8 px-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header & Report Switcher Tabs */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Admin Reports</h1>
            <p className="text-sm text-gray-500">
              Date, Category, Subcategory, aur Product ke mutabiq Orders aur Low Stock reports dekhein.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-gray-100 p-1.5 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition cursor-pointer ${
                activeTab === "orders"
                  ? "bg-blue= text-red shadow-sm"
                  : "text-gray-700 hover:bg-gray-200"
              }`}
            >
              Orders Report
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("low-stock")}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition cursor-pointer flex items-center gap-2 ${
                activeTab === "low-stock"
                  ? "bg-blue= text-red shadow-sm"
                  : "text-gray-700 hover:bg-gray-200"
              }`}
            >
              <span>Low Stock Report</span>
              {lowStockSummary.totalLowStockCount > 0 && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    activeTab === "low-stock"
                      ? "bg-white text-red-600"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {lowStockSummary.totalLowStockCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">
              Report Filters
            </h2>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>

          {activeTab === "orders" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Category
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setSelectedSubcategory("");
                    setSelectedProduct("");
                  }}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Subcategory
                </label>
                <select
                  value={selectedSubcategory}
                  onChange={(e) => {
                    setSelectedSubcategory(e.target.value);
                    setSelectedProduct("");
                  }}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  <option value="">All Subcategories</option>
                  {filteredSubcategories.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Single Product
                </label>
                <select
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  <option value="">All Products</option>
                  {filteredProducts.map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      {prod.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Order Status
                </label>
                <select
                  value={orderStatus}
                  onChange={(e) => setOrderStatus(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm capitalize bg-white"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Category Filter
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setSelectedSubcategory("");
                  }}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Subcategory Filter
                </label>
                <select
                  value={selectedSubcategory}
                  onChange={(e) => setSelectedSubcategory(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  <option value="">All Subcategories</option>
                  {filteredSubcategories.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Low Stock Limit (Remaining Stock ≤)
                </label>
                <input
                  type="number"
                  min="0"
                  value={lowStockThreshold}
                  onChange={(e) =>
                    setLowStockThreshold(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 text-red-700 border border-red-200 text-sm font-medium">
            {error}
          </div>
        )}

        {/* TAB 1: ORDERS REPORT */}
        {activeTab === "orders" ? (
          <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                <span className="text-xs font-bold uppercase text-gray-400">
                  Total Orders
                </span>
                <p className="text-2xl font-extrabold text-gray-900 mt-1">
                  {orderSummary.totalOrders}
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                <span className="text-xs font-bold uppercase text-gray-400">
                  Total Quantity Sold
                </span>
                <p className="text-2xl font-extrabold text-blue-600 mt-1">
                  {orderSummary.totalUnitsSold} units
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                <span className="text-xs font-bold uppercase text-gray-400">
                  Total Sales Amount
                </span>
                <p className="text-2xl font-extrabold text-gray-900 mt-1">
                  RS {Number(orderSummary.totalRevenue).toLocaleString()}
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                <span className="text-xs font-bold uppercase text-gray-400">
                  Estimated Profit
                </span>
                <p className="text-2xl font-extrabold text-emerald-600 mt-1">
                  RS {Number(orderSummary.estimatedProfit).toLocaleString()}
                </p>
              </div>
            </div>

            {/* Orders Report Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-5 border-b border-gray-200 flex items-center justify-between">
                <h3 className="font-bold text-gray-900">
                  Filtered Order Items ({orderRows.length})
                </h3>
                <button
                  type="button"
                  disabled={orderRows.length === 0}
                  onClick={handleExportOrdersCSV}
                  className="bg-gray-900 hover:bg-black text-white text-xs font-bold px-4 py-2 rounded-xl transition disabled:opacity-40 cursor-pointer"
                >
                  Export CSV
                </button>
              </div>

              {loading ? (
                <div className="p-10 text-center text-gray-500 text-sm">
                  Generating orders report...
                </div>
              ) : orderRows.length === 0 ? (
                <div className="p-10 text-center text-gray-500 text-sm">
                  Selected filters ke mutabiq koi order record nahi mila.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
                        <th className="py-3 px-4">Order #</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-4">Category / Subcategory</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Qty</th>
                        <th className="py-3 px-4 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {orderRows.map((row) => (
                        <tr key={row.orderItemId} className="hover:bg-gray-50">
                          <td className="py-3 px-4 font-bold text-blue-600">
                            <Link href={`/admin/orders/${row.orderId}`}>
                              #{row.orderId}
                            </Link>
                          </td>
                          <td className="py-3 px-4 text-xs text-gray-500">
                            {new Date(row.orderDate).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-gray-800">
                              {row.customerFirstName} {row.customerLastName}
                            </div>
                            <div className="text-xs text-gray-400">
                              {row.customerPhone}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-gray-900">
                              {row.productTitle}
                            </div>
                            {row.selectedAttributes && (
                              <div className="text-[11px] text-gray-500">
                                {row.selectedAttributes}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs text-gray-600">
                            <div>{row.categoryName}</div>
                            <div className="text-gray-400">{row.subcategoryName}</div>
                          </td>
                          <td className="py-3 px-4 capitalize text-xs font-semibold">
                            {row.orderStatus}
                          </td>
                          <td className="py-3 px-4 font-bold">{row.quantity}</td>
                          <td className="py-3 px-4 text-right font-bold text-gray-900">
                            RS {Number(row.lineTotal).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* TAB 2: LOW STOCK REPORT */
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                <span className="text-xs font-bold uppercase text-gray-400">
                  Low Stock Products (≤ {lowStockThreshold})
                </span>
                <p className="text-2xl font-extrabold text-amber-600 mt-1">
                  {lowStockSummary.totalLowStockCount}
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                <span className="text-xs font-bold uppercase text-gray-400">
                  Out of Stock (0 Remaining)
                </span>
                <p className="text-2xl font-extrabold text-red-600 mt-1">
                  {lowStockSummary.outOfStockCount}
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase text-gray-400">
                    Restock Inventory
                  </span>
                  <p className="text-xs text-gray-500 mt-1">
                    Stock add karne ke liye inventory page kholein
                  </p>
                </div>
                <Link
                  href="/admin/products/stock"
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition"
                >
                  + Add Stock
                </Link>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-5 border-b border-gray-200 flex items-center justify-between">
                <h3 className="font-bold text-gray-900">
                  Low Stock Products List ({lowStockRows.length})
                </h3>
                <button
                  type="button"
                  disabled={lowStockRows.length === 0}
                  onClick={handleExportLowStockCSV}
                  className="bg-gray-900 hover:bg-black text-white text-xs font-bold px-4 py-2 rounded-xl transition disabled:opacity-40 cursor-pointer"
                >
                  Export CSV
                </button>
              </div>

              {loading ? (
                <div className="p-10 text-center text-gray-500 text-sm">
                  Loading low stock report...
                </div>
              ) : lowStockRows.length === 0 ? (
                <div className="p-10 text-center text-gray-500 text-sm">
                  Is limit ke mutabiq koi low stock product nahi hai.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
                        <th className="py-3 px-4">ID</th>
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-4">Category / Subcategory</th>
                        <th className="py-3 px-4">Price</th>
                        <th className="py-3 px-4">Added Stock</th>
                        <th className="py-3 px-4">Ordered Qty</th>
                        <th className="py-3 px-4">Remaining Stock</th>
                        <th className="py-3 px-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {lowStockRows.map((item) => (
                        <tr key={item.id} className="hover:bg-gray-50">
                          <td className="py-3 px-4 font-bold text-gray-700">
                            #{item.id}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-gray-900">{item.title}</div>
                            <div className="text-xs text-gray-400">
                              {item.sku ? `SKU: ${item.sku}` : ""}
                              {item.brandName ? ` • ${item.brandName}` : ""}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-gray-600">
                            <div>{item.categoryName}</div>
                            <div className="text-gray-400">{item.subcategoryName}</div>
                          </td>
                          <td className="py-3 px-4 font-semibold">
                            RS {Number(item.price).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-gray-600">{item.totalStock}</td>
                          <td className="py-3 px-4 text-gray-600">{item.orderedQty}</td>
                          <td className="py-3 px-4 font-extrabold text-gray-900">
                            {item.remainingStock}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {item.remainingStock === 0 ? (
                              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-200">
                                Out of Stock
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                Low Stock
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}