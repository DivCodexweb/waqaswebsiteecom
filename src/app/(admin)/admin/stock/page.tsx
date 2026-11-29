"use client";

import React, { useEffect, useState, useMemo } from "react";

interface ProductStockItem {
  id: number;
  title: string;
  sku: string | null;
  brandName: string | null;
  price: number;
  discountedPrice: number;
  purchasePrice: number;
  stock: number;
  minPurchaseQty: number;
  imgs: string | null;
}

function extractFirstImage(imgsField: any): string | null {
  if (!imgsField) return null;
  try {
    const parsed = typeof imgsField === "string" ? JSON.parse(imgsField) : imgsField;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return typeof parsed[0] === "string" ? parsed[0] : parsed[0]?.url || null;
    }
    if (parsed?.previews?.[0]) return parsed.previews[0];
    if (parsed?.thumbnails?.[0]) return parsed.thumbnails[0];
    return null;
  } catch {
    return typeof imgsField === "string" &&
      (imgsField.startsWith("http") || imgsField.startsWith("/"))
      ? imgsField
      : null;
  }
}

export default function AdminProductStockPage() {
  const [items, setItems] = useState<ProductStockItem[]>([]);
  const [addQtyMap, setAddQtyMap] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | "bulk" | null>(null);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "out">("all");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const loadProducts = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/stock", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Products load nahi ho sake.");
      setItems(data.products || []);
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const filteredItems = useMemo(() => {
    return items.filter((p) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        String(p.id).includes(q) ||
        (p.sku || "").toLowerCase().includes(q) ||
        (p.brandName || "").toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (stockFilter === "out") return Number(p.stock) <= 0;
      if (stockFilter === "low") return Number(p.stock) > 0 && Number(p.stock) <= 10;
      return true;
    });
  }, [items, search, stockFilter]);

  const handleDirectFieldChange = (
    id: number,
    field: "stock" | "minPurchaseQty",
    value: number
  ) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (field === "stock") {
          return { ...item, stock: Math.max(0, Math.floor(Number(value) || 0)) };
        }
        return {
          ...item,
          minPurchaseQty: Math.max(1, Math.floor(Number(value) || 1)),
        };
      })
    );
  };

  const handleQuickAddPreview = (id: number, amount: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, stock: Math.max(0, Number(item.stock || 0) + amount) }
          : item
      )
    );
  };

  const handleSaveSingle = async (product: ProductStockItem) => {
    setSavingId(product.id);
    setFeedback(null);

    const extraToAdd = Math.floor(Number(addQtyMap[product.id] || 0));
    const finalStock = Math.max(0, Number(product.stock || 0) + extraToAdd);

    try {
      const res = await fetch("/api/admin/stock", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          updates: [
            {
              id: product.id,
              stock: finalStock,
              minPurchaseQty: Math.max(1, Number(product.minPurchaseQty) || 1),
            },
          ],
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Quantity save nahi ho saki.");

      const savedItem = data.updated?.[0];
      if (savedItem) {
        setItems((prev) =>
          prev.map((p) => (p.id === product.id ? { ...p, ...savedItem } : p))
        );
      }
      setAddQtyMap((prev) => ({ ...prev, [product.id]: "" }));
      setFeedback({
        type: "success",
        text: `"${product.title}" ka stock update hokar ${finalStock} units ho gaya!`,
      });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveAll = async () => {
    setSavingId("bulk");
    setFeedback(null);

    const payloadUpdates = items.map((p) => {
      const extraToAdd = Math.floor(Number(addQtyMap[p.id] || 0));
      return {
        id: p.id,
        stock: Math.max(0, Number(p.stock || 0) + extraToAdd),
        minPurchaseQty: Math.max(1, Number(p.minPurchaseQty) || 1),
      };
    });

    try {
      const res = await fetch("/api/admin/stock", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates: payloadUpdates }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Bulk stock update mein masla aaya.");

      setAddQtyMap({});
      await loadProducts();
      setFeedback({
        type: "success",
        text: "Tamam products ki quantity successfully save ho gayi!",
      });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f4f6] py-8 px-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Product Quantity / Stock</h1>
            <p className="text-sm text-gray-500">
              Products mein nayi quantity add karein ya mojooda stock aur minimum purchase quantity update karein.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product, SKU, brand..."
              className="border border-gray-300 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as "all" | "low" | "out")}
              className="border border-gray-300 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Stock</option>
              <option value="low">Low Stock (≤ 10)</option>
              <option value="out">Out of Stock (0)</option>
            </select>
            <button
              type="button"
              disabled={savingId === "bulk"}
              onClick={handleSaveAll}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold px-5 py-2 rounded-xl transition disabled:opacity-50 cursor-pointer"
            >
              {savingId === "bulk" ? "Saving All..." : "Save All Changes"}
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-4 rounded-xl text-sm font-medium border ${
              feedback.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-red-50 text-red-800 border-red-200"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-gray-500 text-sm">Loading products...</div>
          ) : filteredItems.length === 0 ? (
            <div className="p-10 text-center text-gray-500 text-sm">Koi product nahi mila.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
                    <th className="py-3.5 px-4">Product</th>
                    <th className="py-3.5 px-4">Price</th>
                    <th className="py-3.5 px-4 w-32">Current Stock</th>
                    <th className="py-3.5 px-4 w-44">Add Quantity (+)</th>
                    <th className="py-3.5 px-4 w-28">Min Qty</th>
                    <th className="py-3.5 px-4 text-right w-32">Save</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredItems.map((prod) => {
                    const imgSrc = extractFirstImage(prod.imgs);
                    const addVal = addQtyMap[prod.id] || "";
                    const previewTotal =
                      Math.max(0, Number(prod.stock || 0)) +
                      Math.floor(Number(addVal || 0));

                    return (
                      <tr key={prod.id} className="hover:bg-gray-50/70 transition">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            {imgSrc ? (
                              <img
                                src={imgSrc}
                                alt={prod.title}
                                className="w-12 h-12 rounded-lg object-cover border shrink-0"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-lg bg-gray-100 border flex items-center justify-center text-[10px] text-gray-400 shrink-0">
                                No Img
                              </div>
                            )}
                            <div>
                              <div className="font-bold text-gray-900">{prod.title}</div>
                              <div className="text-xs text-gray-400">
                                ID: {prod.id}
                                {prod.sku ? ` • SKU: ${prod.sku}` : ""}
                                {prod.brandName ? ` • ${prod.brandName}` : ""}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-semibold text-gray-800">
                          RS{" "}
                          {Number(
                            prod.discountedPrice > 0 && prod.discountedPrice < prod.price
                              ? prod.discountedPrice
                              : prod.price
                          ).toLocaleString()}
                        </td>

                        <td className="py-3.5 px-4">
                          <input
                            type="number"
                            min="0"
                            value={prod.stock}
                            onChange={(e) =>
                              handleDirectFieldChange(prod.id, "stock", Number(e.target.value))
                            }
                            className="w-24 border border-gray-300 rounded-lg px-2.5 py-1.5 font-bold text-gray-900"
                          />
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="0"
                              placeholder="+ Qty"
                              value={addVal}
                              onChange={(e) =>
                                setAddQtyMap((prev) => ({
                                  ...prev,
                                  [prod.id]: e.target.value,
                                }))
                              }
                              className="w-20 border border-gray-300 rounded-lg px-2.5 py-1.5 text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => handleQuickAddPreview(prod.id, 10)}
                              title="Add 10"
                              className="px-2 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-bold cursor-pointer"
                            >
                              +10
                            </button>
                          </div>
                          {addVal && Number(addVal) > 0 && (
                            <div className="text-[11px] text-blue-600 font-semibold mt-1">
                              New Stock: {previewTotal}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <input
                            type="number"
                            min="1"
                            value={prod.minPurchaseQty}
                            onChange={(e) =>
                              handleDirectFieldChange(
                                prod.id,
                                "minPurchaseQty",
                                Number(e.target.value)
                              )
                            }
                            className="w-20 border border-gray-300 rounded-lg px-2.5 py-1.5 text-sm"
                          />
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={savingId === prod.id}
                            onClick={() => handleSaveSingle(prod)}
                            className="bg-blue hover:bg-green text-white text-xs font-bold px-3.5 py-2 rounded-lg transition disabled:opacity-50 cursor-pointer"
                          >
                            {savingId === prod.id ? "Saving..." : "Update"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}