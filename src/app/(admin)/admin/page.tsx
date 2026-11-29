"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

interface DashboardSummary {
  products: { total: number; active: number; inactive: number };
  categories: { total: number; subcategoriesTotal: number };
  orders: { total: number; byStatus: Record<string, number> };
  sales: {
    totalUnitsSold: number;
    totalRevenue: number;
    totalCost: number;
    estimatedProfit: number;
  };
  hunttome: { total: number; byStatus: Record<string, number> };
  users: { total: number; admins: number; customers: number };
}

interface TableBucket {
  label: string;
  count: number;
  rows: any[];
}

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [tables, setTables] = useState<Record<string, TableBucket>>({});
  const [selectedTable, setSelectedTable] = useState<string>("products");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Dashboard load nahi ho saka.");

      setSummary(data.summary);
      setTables(data.tables || {});
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const currentBucket = tables[selectedTable];
  const currentRows = currentBucket?.rows || [];
  const columns =
    currentRows.length > 0
      ? Object.keys(currentRows[0]).filter((k) => k !== "password")
      : [];

  return (
    <div className="min-h-screen  py-8 px-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-sm text-gray-500">
              Products, Categories, Orders, Sales, Revenue, Estimated Profit, Hunt-to-Me, Users aur All Tables Reporting.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/orders"
              className="bg-green hover:bg-blue text-white text-xs font-bold px-4 py-2.5 rounded-xl transition"
            >
              Orders
            </Link>
            <Link
              href="/admin/stock"
              className="bg-green hover:bg-blue text-white text-xs font-bold px-4 py-2.5 rounded-xl transition"
            >
              Stock / Quantity
            </Link>
            <Link
              href="/admin/reports"
              className="bg-green hover:bg-blue text-white text-xs font-bold px-4 py-2.5 rounded-xl transition"
            >
              Detailed Reports
            </Link>
            <Link
              href="/admin/hunttome"
              className="bg-green hover:bg-blue text-white text-xs font-bold px-4 py-2.5 rounded-xl transition"
            >
              Hunt To Me
            </Link>
            <button
              type="button"
              onClick={loadDashboard}
              className="bg-red hover:bg-gray-200 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition cursor-pointer"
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

        {loading || !summary ? (
          <div className="bg-white p-12 rounded-2xl shadow-sm border border-gray-200 text-center text-gray-500 text-sm">
            Loading dashboard reporting...
          </div>
        ) : (
          <>
            {/* Row 1: Products, Categories, Sales, Revenue, Estimated Profit */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200">
                <span className="text-xs font-bold uppercase text-gray-400">Products</span>
                <p className="text-2xl font-extrabold text-gray-900 mt-1">
                  {summary.products.total}
                </p>
                <div className="flex items-center gap-3 mt-2 text-xs font-semibold">
                  <span className="text-emerald-600">Active: {summary.products.active}</span>
                  <span className="text-red-500">Inactive: {summary.products.inactive}</span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200">
                <span className="text-xs font-bold uppercase text-gray-400">Categories</span>
                <p className="text-2xl font-extrabold text-gray-900 mt-1">
                  {summary.categories.total}
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  Subcategories: <strong>{summary.categories.subcategoriesTotal}</strong>
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200">
                <span className="text-xs font-bold uppercase text-gray-400">Total Sales</span>
                <p className="text-2xl font-extrabold text-blue-600 mt-1">
                  {summary.sales.totalUnitsSold} units
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  Orders: <strong>{summary.orders.total}</strong>
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200">
                <span className="text-xs font-bold uppercase text-gray-400">Total Revenue</span>
                <p className="text-2xl font-extrabold text-gray-900 mt-1">
                  RS {Number(summary.sales.totalRevenue).toLocaleString()}
                </p>
                <p className="text-xs text-gray-400 mt-2">
                  Cost: RS {Number(summary.sales.totalCost).toLocaleString()}
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200">
                <span className="text-xs font-bold uppercase text-gray-400">
                  Estimated Profit
                </span>
                <p
                  className={`text-2xl font-extrabold mt-1 ${
                    summary.sales.estimatedProfit >= 0 ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  RS {Number(summary.sales.estimatedProfit).toLocaleString()}
                </p>
                <p className="text-xs text-gray-400 mt-2">Excl. cancelled orders</p>
              </div>
            </div>

            {/* Row 2: Orders Status-wise Count, Hunt To Me, Users */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Orders Status Breakdown */}
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold uppercase text-gray-500">
                    Orders Status Count ({summary.orders.total})
                  </h2>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  {Object.entries(summary.orders.byStatus).map(([st, cnt]) => (
                    <div
                      key={st}
                      className="bg-gray-50 border border-gray-200 rounded-xl p-2.5 flex items-center justify-between"
                    >
                      <span className="capitalize font-semibold text-gray-700">{st}</span>
                      <span className="font-extrabold text-gray-900">{cnt}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hunt To Me Breakdown */}
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 space-y-3">
                <h2 className="text-sm font-bold uppercase text-gray-500">
                  Hunt To Me ({summary.hunttome.total})
                </h2>
                <div className="grid grid-cols-3 gap-2.5 text-xs">
                  {Object.entries(summary.hunttome.byStatus).map(([st, cnt]) => (
                    <div
                      key={st}
                      className="bg-gray-50 border border-gray-200 rounded-xl p-2.5 flex flex-col"
                    >
                      <span className="capitalize text-gray-500 font-medium">{st}</span>
                      <span className="text-base font-extrabold text-gray-900 mt-0.5">{cnt}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Users Breakdown */}
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 space-y-3">
                <h2 className="text-sm font-bold uppercase text-gray-500">
                  Users ({summary.users.total})
                </h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                    <span className="text-gray-500 block">Customers</span>
                    <span className="text-lg font-extrabold text-gray-900">
                      {summary.users.customers}
                    </span>
                  </div>
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                    <span className="text-gray-500 block">Admins</span>
                    <span className="text-lg font-extrabold text-blue-600">
                      {summary.users.admins}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Row 3: All Tables Selector & Data View */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">All Date</h2>
                <p className="text-xs text-gray-500">
                  select section to view all records (Click on the name to view its records)
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {Object.entries(tables).map(([key, bucket]) => {
                  const active = selectedTable === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedTable(key)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-2 ${
                        active
                          ? "bg-blue text-white border-blue-600 shadow-sm"
                          : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                      }`}
                    >
                      <span>{bucket.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                          active ? "bg-blue text-blue-700" : "bg-gray-200 text-gray-700"
                        }`}
                      >
                        {bucket.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Table Records */}
              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                  <span className="text-sm font-bold text-gray-800">
                    {currentBucket?.label || "Table"} ({currentRows.length} records)
                  </span>
                </div>

                {currentRows.length === 0 ? (
                  <div className="p-8 text-center text-sm text-gray-500">
                    Is table mein abhi koi data nahi hai.
                  </div>
                ) : (
                  <div className="overflow-x-auto max-h-[460px]">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-gray-100 border-b border-gray-200 uppercase text-gray-600">
                        <tr>
                          {columns.map((col) => (
                            <th key={col} className="py-2.5 px-3 whitespace-nowrap">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {currentRows.map((row: any, rIdx: number) => (
                          <tr key={row.id ?? rIdx} className="hover:bg-gray-50">
                            {columns.map((col) => {
                              const val = row[col];
                              const displayVal =
                                val === null || val === undefined
                                  ? "—"
                                  : typeof val === "object"
                                  ? JSON.stringify(val)
                                  : String(val);

                              return (
                                <td
                                  key={col}
                                  className="py-2.5 px-3 text-gray-700 max-w-[260px] truncate"
                                  title={displayVal}
                                >
                                  {displayVal}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}