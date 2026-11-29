"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";

interface SimpleOrder {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  town: string;
  country: string;
  totalAmount: number;
  status: string;
  createdAt: string;
  itemsCount: number;
  totalQty: number;
}

const STATUS_OPTIONS = ["all", "pending", "processing", "shipped", "delivered", "cancelled"];

function getStatusBadge(status: string) {
  switch (status.toLowerCase()) {
    case "delivered":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "shipped":
    case "processing":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "cancelled":
      return "bg-red-100 text-red-800 border-red-200";
    default:
      return "bg-amber-100 text-amber-800 border-amber-200";
  }
}

export default function AdminOrdersListPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<SimpleOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Orders load nahi ho sake.");
      setOrders(data.orders || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      const matchStatus = statusFilter === "all" || ord.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchQuery =
        !q ||
        String(ord.id).includes(q) ||
        `${ord.firstName} ${ord.lastName}`.toLowerCase().includes(q) ||
        ord.phone.toLowerCase().includes(q) ||
        ord.email.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [orders, statusFilter, search]);

  return (
    <div className="min-h-screen bg-[#f3f4f6] py-8 px-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
            <p className="text-sm text-gray-500">
              Kisi order par click karein usay open karke edit, products add/remove, ya status change karne ke liye.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Order #, name, phone..."
              className="border border-gray-300 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-xl px-3.5 py-2 text-sm capitalize bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st === "all" ? "All Status" : st}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={fetchOrders}
              className="bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-medium px-4 py-2 rounded-xl transition cursor-pointer"
            >
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 text-red-700 border border-red-200 text-sm font-medium">
            {error}
          </div>
        )}

        {/* Simple Orders Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-gray-500 text-sm">Loading orders...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-10 text-center text-gray-500 text-sm">Koi order nahi mila.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
                    <th className="py-3.5 px-4">Order ID</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Phone</th>
                    <th className="py-3.5 px-4">Items</th>
                    <th className="py-3.5 px-4">Total</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredOrders.map((ord) => (
                    <tr
                      key={ord.id}
                      onClick={() => router.push(`/admin/orders/${ord.id}`)}
                      className="hover:bg-blue-50/50 transition cursor-pointer"
                    >
                      <td className="py-3.5 px-4 font-bold text-gray-900">#{ord.id}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-gray-800">
                          {ord.firstName} {ord.lastName}
                        </div>
                        <div className="text-xs text-gray-400">
                          {ord.town}, {ord.country}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-gray-700">{ord.phone}</td>
                      <td className="py-3.5 px-4 text-gray-700">
                        {ord.itemsCount} items ({ord.totalQty} qty)
                      </td>
                      <td className="py-3.5 px-4 font-bold text-gray-900">
                        RS {Number(ord.totalAmount).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border capitalize ${getStatusBadge(
                            ord.status
                          )}`}
                        >
                          {ord.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-500">
                        {new Date(ord.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/admin/orders/${ord.id}`);
                          }}
                          className="bg-blue hover:bg-green text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                        >
                          Open & Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}