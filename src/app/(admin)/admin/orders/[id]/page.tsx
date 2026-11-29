"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

interface OrderItemRecord {
  id?: number;
  orderId?: number;
  productId: number;
  title: string;
  price: number;
  quantity: number;
  image: string | null;
  selectedAttributes: string | null;
}

interface OrderDetail {
  id: number;
  firstName: string;
  lastName: string;
  companyName: string | null;
  country: string;
  address: string;
  addressTwo: string | null;
  town: string;
  phone: string;
  email: string;
  notes: string | null;
  totalAmount: number;
  status: string;
  createdAt: string;
  items: OrderItemRecord[];
}

interface ProductItem {
  id: number;
  title: string;
  price: number;
  discountedPrice: number;
  stock: number;
  minPurchaseQty: number;
  imgs: string | null;
  attributesList?: string | null;
}

interface GlobalAttribute {
  id: number;
  title: string;
  list: string | string[];
}

const STATUS_OPTIONS = ["pending", "processing", "shipped", "delivered", "cancelled"];

function parseListValues(listField: any): string[] {
  if (!listField) return [];
  if (Array.isArray(listField)) return listField.map(String);
  try {
    const parsed = JSON.parse(listField);
    if (Array.isArray(parsed)) return parsed.map(String);
  } catch {
    return String(listField)
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function parseSavedAttributes(raw: string | null): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const normalized: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (v !== undefined && v !== null) {
          normalized[String(k)] = String(v);
        }
      }
      return normalized;
    }
  } catch {
    // Plain text fallback
  }
  return {};
}

function stringifyAttributes(map: Record<string, string>): string | null {
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(map)) {
    if (v && v.trim()) {
      clean[k] = v.trim();
    }
  }
  return Object.keys(clean).length > 0 ? JSON.stringify(clean) : null;
}

function extractProductImage(imgsField: any): string | null {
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
    return typeof imgsField === "string" && (imgsField.startsWith("http") || imgsField.startsWith("/"))
      ? imgsField
      : null;
  }
}

export default function AdminOrderEditPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.id ? String(params.id) : "";

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [productsList, setProductsList] = useState<ProductItem[]>([]);
  const [globalAttributes, setGlobalAttributes] = useState<GlobalAttribute[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Add Product panel state
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [newQty, setNewQty] = useState<number>(1);
  const [newSelectedAttrs, setNewSelectedAttrs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!orderId) return;

    async function loadOrderDetail() {
      setLoading(true);
      setFeedback(null);
      try {
        const res = await fetch(`/api/admin/orders/${orderId}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Order load nahi ho saka.");

        setOrder(data.order);
        setProductsList(data.products || []);
        setGlobalAttributes(data.attributes || []);
      } catch (err: any) {
        setFeedback({ type: "error", text: err.message });
      } finally {
        setLoading(false);
      }
    }

    loadOrderDetail();
  }, [orderId]);

  const recalcTotal = (items: OrderItemRecord[]) =>
    items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0);

  const chosenProduct = productsList.find((p) => String(p.id) === selectedProductId) || null;
  const chosenStock = Number(chosenProduct?.stock) || 0;
  const chosenMinQty = chosenProduct?.minPurchaseQty ? Number(chosenProduct.minPurchaseQty) : 1;

  const handleSelectProduct = (prodIdStr: string) => {
    setSelectedProductId(prodIdStr);
    setNewSelectedAttrs({});
    const found = productsList.find((p) => String(p.id) === prodIdStr);
    setNewQty(found?.minPurchaseQty ? Math.max(1, Number(found.minPurchaseQty)) : 1);
  };

  const handleNewAttrToggle = (attrTitle: string, val: string) => {
    setNewSelectedAttrs((prev) => ({
      ...prev,
      [attrTitle]: prev[attrTitle] === val ? "" : val,
    }));
  };

  const handleAddProductToOrder = () => {
    if (!order || !chosenProduct) {
      setFeedback({ type: "error", text: "Pehle add karne ke liye product select karein." });
      return;
    }

    if (globalAttributes.length > 0) {
      for (const attr of globalAttributes) {
        if (!newSelectedAttrs[attr.title]) {
          setFeedback({
            type: "error",
            text: `Please select ${attr.title} before adding this product.`,
          });
          return;
        }
      }
    }

    const effectivePrice =
      chosenProduct.discountedPrice > 0 && chosenProduct.discountedPrice < chosenProduct.price
        ? chosenProduct.discountedPrice
        : chosenProduct.price;

    const newItem: OrderItemRecord = {
      productId: chosenProduct.id,
      title: chosenProduct.title,
      price: effectivePrice,
      quantity: Math.max(1, newQty),
      image: extractProductImage(chosenProduct.imgs),
      selectedAttributes: stringifyAttributes(newSelectedAttrs),
    };

    const nextItems = [...order.items, newItem];
    setOrder({
      ...order,
      items: nextItems,
      totalAmount: recalcTotal(nextItems),
    });

    setSelectedProductId("");
    setNewQty(1);
    setNewSelectedAttrs({});
    setFeedback({
      type: "success",
      text: `${chosenProduct.title} order mein add ho gaya (Save Order click karein).`,
    });
  };

  const handleExistingItemChange = (
    index: number,
    field: "quantity" | "price",
    value: number
  ) => {
    if (!order) return;
    const nextItems = order.items.map((item, idx) => {
      if (idx !== index) return item;
      if (field === "quantity") {
        return { ...item, quantity: Math.max(1, Number(value) || 1) };
      }
      return { ...item, price: Math.max(0, Number(value) || 0) };
    });

    setOrder({
      ...order,
      items: nextItems,
      totalAmount: recalcTotal(nextItems),
    });
  };

  // Existing item ke attribute ko select/change karne ka handler
  const handleExistingAttrSelect = (itemIndex: number, attrTitle: string, val: string) => {
    if (!order) return;
    const nextItems = order.items.map((item, idx) => {
      if (idx !== itemIndex) return item;
      const currentMap = parseSavedAttributes(item.selectedAttributes);
      const nextMap = { ...currentMap };
      if (nextMap[attrTitle] === val) {
        delete nextMap[attrTitle];
      } else {
        nextMap[attrTitle] = val;
      }
      return {
        ...item,
        selectedAttributes: stringifyAttributes(nextMap),
      };
    });

    setOrder({
      ...order,
      items: nextItems,
    });
  };

  const handleRemoveItem = (index: number) => {
    if (!order) return;
    if (order.items.length <= 1) {
      setFeedback({
        type: "error",
        text: "Order mein kam az kam ek product rehna zaroori hai.",
      });
      return;
    }
    const nextItems = order.items.filter((_, idx) => idx !== index);
    setOrder({
      ...order,
      items: nextItems,
      totalAmount: recalcTotal(nextItems),
    });
  };

  const handleSaveChanges = async () => {
    if (!order) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: order.status,
          notes: order.notes,
          items: order.items,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save karne mein masla aaya.");

      setOrder(data.order);
      setFeedback({ type: "success", text: `Order #${order.id} successfully update ho gaya!` });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const renderAttributeSelector = (
    attr: GlobalAttribute,
    currentValue: string,
    onSelect: (val: string) => void
  ) => {
    const valuesList = parseListValues(attr.list);
    // Agar saved value list mein na ho (jaise "Mediam" vs "Medium"), tab bhi usay option list mein show karein taake selected dikhe
    const allOptions =
      currentValue && !valuesList.includes(currentValue)
        ? [currentValue, ...valuesList]
        : valuesList;

    const isColor =
      attr.title.toLowerCase().includes("color") ||
      attr.title.toLowerCase().includes("rang");

    return (
      <div key={attr.id} className="space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-gray-600 uppercase tracking-wide">
            {attr.title}:
          </span>
          {currentValue && (
            <span className="text-[11px] font-semibold text-blue-600">{currentValue}</span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {allOptions.map((val) => {
            const isChosen = currentValue === val;
            return isColor ? (
              <button
                key={val}
                type="button"
                onClick={() => onSelect(val)}
                className={`flex items-center gap-1.5 px-2.5 py-1 border rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  isChosen
                    ? "border-blue-600 ring-2 ring-blue-500/20 bg-blue-50 text-blue-700 font-semibold"
                    : "border-gray-300 hover:border-gray-700 text-gray-700 bg-white"
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-gray-300 inline-block shrink-0"
                  style={{ backgroundColor: val.trim() }}
                />
                <span>{val}</span>
              </button>
            ) : (
              <button
                key={val}
                type="button"
                onClick={() => onSelect(val)}
                className={`px-3 py-1 border rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  isChosen
                    ? "bg-blue-600 text-red border-red shadow-sm font-semibold"
                    : "bg-gray-50 text-gray-700 border-gray-300 hover:border-gray-700"
                }`}
              >
                {val}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f4f6] py-12 px-4 text-center text-gray-500">
        Loading order details...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[#f3f4f6] py-12 px-4 text-center space-y-4">
        <p className="text-lg font-bold text-gray-800">Order nahi mila.</p>
        <Link
          href="/admin/orders"
          className="inline-block bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
        >
          Back to Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f3f4f6] py-8 px-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Navigation & Save */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => router.push("/admin/orders")}
                className="text-sm font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                ← Back to Orders
              </button>
              <h1 className="text-2xl font-bold text-gray-900">Edit Order #{order.id}</h1>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Customer:{" "}
              <strong className="text-gray-800">
                {order.firstName} {order.lastName}
              </strong>{" "}
              • {order.phone} • {order.email}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              Address: {order.address}
              {order.addressTwo ? `, ${order.addressTwo}` : ""}, {order.town}, {order.country}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase text-gray-400 mb-1">
                Order Status
              </label>
              <select
                value={order.status}
                onChange={(e) => setOrder({ ...order, status: e.target.value })}
                className="border border-gray-300 rounded-xl px-3.5 py-2 text-sm font-semibold capitalize bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="text-right">
              <span className="block text-[11px] font-bold uppercase text-gray-400">
                Order Total
              </span>
              <span className="text-2xl font-extrabold text-gray-900">
                RS {Number(order.totalAmount).toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveChanges}
              className="bg-blue  hover:bg-green text-white font-bold px-6 py-3 rounded-xl text-sm transition disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving..." : "Save Order"}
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

        {/* Current Order Items (Selectable & Editable Attributes) */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 space-y-4">
          <h2 className="text-lg font-bold text-gray-900">
            Current Order Items ({order.items.length})
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase text-gray-400">
                  <th className="py-3 pr-3">Product</th>
                  <th className="py-3 px-3">Selected Attributes</th>
                  <th className="py-3 px-3 w-32">Unit Price</th>
                  <th className="py-3 px-3 w-28">Quantity</th>
                  <th className="py-3 px-3 w-32">Subtotal</th>
                  <th className="py-3 pl-3 w-24 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {order.items.map((item, idx) => {
                  const itemAttrsMap = parseSavedAttributes(item.selectedAttributes);
                  // Agar item ke attributes mein koi extra key ho jo globalAttributes mein na ho, to usay bhi show karein
                  const extraAttrKeys = Object.keys(itemAttrsMap).filter(
                    (key) =>
                      !globalAttributes.some(
                        (ga) => ga.title.toLowerCase() === key.toLowerCase()
                      )
                  );

                  return (
                    <tr key={`${item.productId}-${idx}`} className="align-top">
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-3">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.title}
                              className="w-12 h-12 rounded-lg object-cover border shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-gray-100 border flex items-center justify-center text-[10px] text-gray-400 shrink-0">
                              No Img
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-gray-800">{item.title}</div>
                            <div className="text-xs text-gray-400">ID: {item.productId}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="space-y-2.5">
                          {globalAttributes.map((attr) =>
                            renderAttributeSelector(
                              attr,
                              itemAttrsMap[attr.title] || "",
                              (val) => handleExistingAttrSelect(idx, attr.title, val)
                            )
                          )}

                          {extraAttrKeys.map((extraKey) => (
                            <div key={extraKey} className="space-y-1">
                              <span className="text-[11px] font-bold text-black uppercase tracking-wide">
                                {extraKey}:
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleExistingAttrSelect(idx, extraKey, itemAttrsMap[extraKey])
                                  }
                                  className="px-3 py-1 border rounded-lg text-xs font-semibold  text-black border-blue-600 "
                                >
                                  {itemAttrsMap[extraKey]}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.price}
                          onChange={(e) =>
                            handleExistingItemChange(idx, "price", Number(e.target.value))
                          }
                          className="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 text-sm"
                        />
                      </td>

                      <td className="py-3.5 px-3">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) =>
                            handleExistingItemChange(idx, "quantity", Number(e.target.value))
                          }
                          className="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 text-sm"
                        />
                      </td>

                      <td className="py-3.5 px-3 font-bold text-gray-900">
                        RS {(Number(item.price) * Number(item.quantity)).toLocaleString()}
                      </td>

                      <td className="py-3.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="bg-red hover:bg-red-100 text-white font-semibold text-xs px-3 py-1.5 rounded-lg transition cursor-pointer"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add New Product Section */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Add Product to Order</h2>
            <p className="text-xs text-gray-500">
              Product select karein aur attributes choose karke order mein add karein.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">
                Select Product
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => handleSelectProduct(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Choose a product --</option>
                {productsList.map((prod) => {
                  const effPrice =
                    prod.discountedPrice > 0 && prod.discountedPrice < prod.price
                      ? prod.discountedPrice
                      : prod.price;
                  return (
                    <option key={prod.id} value={prod.id}>
                      {prod.title} — RS {Number(effPrice).toLocaleString()} (Stock: {prod.stock})
                    </option>
                  );
                })}
              </select>
            </div>

            {chosenProduct && (
              <div className="flex items-center justify-between bg-gray-50 p-3.5 rounded-xl border border-gray-200">
                <div>
                  <div className="text-xs text-gray-500">Selected Price</div>
                  <div className="text-lg font-extrabold text-gray-900">
                    RS{" "}
                    {(chosenProduct.discountedPrice > 0 &&
                    chosenProduct.discountedPrice < chosenProduct.price
                      ? chosenProduct.discountedPrice
                      : chosenProduct.price
                    ).toLocaleString()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-gray-500">Available Stock</div>
                  <div
                    className={`text-sm font-bold ${
                      chosenStock > 0 ? "text-emerald-600" : "text-red-500"
                    }`}
                  >
                    {chosenStock > 0 ? `${chosenStock} units` : "Out of stock"}
                  </div>
                </div>
              </div>
            )}
          </div>

          {chosenProduct && globalAttributes.length > 0 && (
            <div className="space-y-4 border-t border-b border-gray-200 py-5">
              <h3 className="text-sm font-bold text-gray-800">Select Options:</h3>
              {globalAttributes.map((attr) =>
                renderAttributeSelector(attr, newSelectedAttrs[attr.title] || "", (val) =>
                  handleNewAttrToggle(attr.title, val)
                )
              )}
            </div>
          )}

          {chosenProduct && (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center border border-gray-300 rounded-xl overflow-hidden bg-gray-50">
                <button
                  type="button"
                  disabled={newQty <= chosenMinQty}
                  onClick={() => setNewQty((q) => Math.max(chosenMinQty, q - 1))}
                  className="px-4 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold transition disabled:opacity-50 cursor-pointer"
                >
                  -
                </button>
                <input
                  type="number"
                  min={chosenMinQty}
                  max={chosenStock > 0 ? chosenStock : 9999}
                  value={newQty}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (isNaN(parsed)) {
                      setNewQty(chosenMinQty);
                    } else if (chosenStock > 0 && parsed > chosenStock) {
                      setNewQty(chosenStock);
                    } else {
                      setNewQty(Math.max(chosenMinQty, parsed));
                    }
                  }}
                  className="w-16 text-center py-2.5 font-semibold text-gray-900 bg-transparent focus:outline-none"
                />
                <button
                  type="button"
                  disabled={chosenStock > 0 && newQty >= chosenStock}
                  onClick={() =>
                    setNewQty((q) => (chosenStock > 0 ? Math.min(chosenStock, q + 1) : q + 1))
                  }
                  className="px-4 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold transition disabled:opacity-50 cursor-pointer"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddProductToOrder}
                className="bg-green hover:bg-black text-white font-semibold px-6 py-3 rounded-xl text-sm transition cursor-pointer"
              >
                + Add Product to Order
              </button>
            </div>
          )}
        </div>

        {/* Notes & Bottom Save */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1">
            <label className="block text-xs font-bold uppercase text-gray-400 mb-1.5">
              Order Notes
            </label>
            <input
              type="text"
              value={order.notes || ""}
              onChange={(e) => setOrder({ ...order, notes: e.target.value })}
              placeholder="Admin ya delivery notes..."
              className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-sm"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveChanges}
            className="bg-blue hover:bg-green text-white font-bold px-7 py-3 rounded-xl text-sm transition disabled:opacity-50 cursor-pointer"
          >
            {saving ? "Saving..." : "Save Order Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}