"use client";

import React, { useEffect, useState, useMemo } from "react";

interface HuntToMeItem {
  id: number;
  productName: string;
  userId: string;
  description: string | null;
  name: string;
  companyName: string | null;
  country: string;
  address: string;
  addressTwo: string | null;
  town: string;
  phone: string;
  whatsapp: string;
  email: string;
  notes: string | null;
  quantity: number;
  image: string | null;
  status: string;
  createdAt: string;
}

const STATUS_LIST = ["pending", "processing", "completed"] as const;

export default function AdminHuntToMePage() {
  const [requests, setRequests] = useState<HuntToMeItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const fetchRequests = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/hunttome", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Requests load nahi ho sakein.");
      }
      setRequests(data.requests || []);
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const filteredRequests = useMemo(() => {
    return requests.filter((item) => {
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        String(item.id).includes(q) ||
        item.productName.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.whatsapp.toLowerCase().includes(q) ||
        item.userId.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [requests, statusFilter, search]);

  const handleStatusUpdate = async (id: number, nextStatus: string) => {
    setUpdatingId(id);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/hunttome", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Status update nahi ho saka.");
      }

      setRequests((prev) =>
        prev.map((reqItem) =>
          reqItem.id === id ? { ...reqItem, status: data.data?.status || nextStatus } : reqItem
        )
      );
      setFeedback({
        type: "success",
        text: `Request #${id} ka status "${nextStatus}" update ho gaya!`,
      });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setUpdatingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return "bg-green-100 text-green-800 border-green-200";
      case "processing":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-amber-100 text-amber-800 border-amber-200";
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f4f6] py-8 px-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header & Filters */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Admin - Hunt To Me Requests</h1>
            <p className="text-sm text-gray-500">
              Customer requests view karein aur status ko pending, processing ya completed set karein.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product, name, phone, user ID..."
              className="border border-gray-300 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-xl px-3.5 py-2 text-sm capitalize bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              {STATUS_LIST.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={fetchRequests}
              className="bg-green-600 hover:bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-xl transition cursor-pointer"
            >
              Refresh
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-4 rounded-xl text-sm font-medium border ${
              feedback.type === "success"
                ? "bg-green-50 text-green-800 border-green-200"
                : "bg-red-50 text-red-800 border-red-200"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Requests List */}
        {loading ? (
          <div className="bg-white p-10 rounded-2xl shadow-sm border border-gray-200 text-center text-gray-500 text-sm">
            Loading hunt-to-me requests...
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="bg-white p-10 rounded-2xl shadow-sm border border-gray-200 text-center text-gray-500 text-sm">
            Koi hunt-to-me request nahi mili.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRequests.map((item) => (
              <div
                key={item.id}
                className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col md:flex-row gap-6"
              >
                {/* Product Image */}
                <div className="w-full md:w-40 h-40 shrink-0 rounded-xl overflow-hidden bg-gray-100 border flex items-center justify-center">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-gray-400">No Image</span>
                  )}
                </div>

                {/* Details & Status Controls */}
                <div className="flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-bold text-gray-900">{item.productName}</h2>
                        <p className="text-xs text-gray-400">
                          Request #{item.id} • User ID:{" "}
                          <strong className="text-gray-600">{item.userId}</strong> • Qty:{" "}
                          <strong className="text-gray-700">{item.quantity}</strong> •{" "}
                          {new Date(item.createdAt).toLocaleString()}
                        </p>
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border capitalize ${getStatusBadge(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </div>

                    {item.description && (
                      <p className="text-sm text-gray-600">{item.description}</p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-3 border-t border-gray-100 text-xs text-gray-600">
                      <div>
                        <span className="font-semibold text-gray-800">Customer:</span> {item.name}
                        {item.companyName ? ` (${item.companyName})` : ""}
                      </div>
                      <div>
                        <span className="font-semibold text-gray-800">Phone:</span> {item.phone}
                      </div>
                      <div>
                        <span className="font-semibold text-gray-800">WhatsApp:</span>{" "}
                        {item.whatsapp}
                      </div>
                      <div>
                        <span className="font-semibold text-gray-800">Email:</span> {item.email}
                      </div>
                      <div className="sm:col-span-2">
                        <span className="font-semibold text-gray-800">Address:</span> {item.address}
                        {item.addressTwo ? `, ${item.addressTwo}` : ""}, {item.town}, {item.country}
                      </div>
                      {item.notes && (
                        <div className="sm:col-span-2 lg:col-span-3">
                          <span className="font-semibold text-gray-800">Notes:</span> {item.notes}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Status Action Buttons (Green default, Blue on hover) */}
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-gray-100">
                    <span className="text-xs font-semibold text-gray-500 mr-1">Change Status:</span>
                    {STATUS_LIST.map((st) => {
                      const isCurrent = item.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          disabled={updatingId === item.id || isCurrent}
                          onClick={() => handleStatusUpdate(item.id, st)}
                          className={`px-4 py-1.5 rounded-xl text-xs font-bold capitalize text-black bg-green-600 hover:bg-blue-600 transition cursor-pointer disabled:opacity-50 ${
                            isCurrent ? "ring-2 text-red ring-green" : ""
                          }`}
                        >
                          {updatingId === item.id ? "Updating..." : st}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}