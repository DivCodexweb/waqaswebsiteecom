"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

interface HuntRequest {
  id: number;
  userId: string;
  productName: string;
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

export default function HuntToMeListPage() {
  const { data: session, status: sessionStatus } = useSession();
  const activeUserId = ((session?.user as any)?.id as string) || "temp001";

  const [requests, setRequests] = useState<HuntRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRequests = useCallback(async (targetUserId: string) => {
    const cleanId = targetUserId.trim() || "temp001";
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/user/hunttome?userId=${encodeURIComponent(cleanId)}`,
        { cache: "no-store" }
      );
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Requests load nahi ho sakein.");
      }

      setRequests(data.requests || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (sessionStatus !== "loading") {
      fetchRequests(activeUserId);
    }
  }, [activeUserId, sessionStatus, fetchRequests]);

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "approved":
      case "completed":
        return "bg-green-100 text-green-800 border-green-200";
      case "rejected":
      case "cancelled":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 mt-45">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 bg-white p-6 rounded-xl ">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">My Hunt-To-Me Requests</h1>
            
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => fetchRequests(activeUserId)}
              className="bg-blue hover:bg-red text-white text-sm font-medium px-4 py-2 rounded-lg transition"
            >
              Refresh
            </button>
            <Link
              href="/hunttome"
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
            >
              + New Request
            </Link>
          </div>
        </div>

        {error && (
          <div className="p-4 mb-6 rounded-lg bg-red-50 text-red-700 border border-red-200 text-sm font-medium">
            {error}
          </div>
        )}

        {loading || sessionStatus === "loading" ? (
          <div className="bg-white p-10 rounded-xl shadow-sm border border-gray-100 text-center text-gray-500">
            Loading aapki requests...
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-white p-10 rounded-xl shadow-sm border border-gray-100 text-center">
            <p className="text-gray-600 font-medium mb-2">
              User ID ({activeUserId}) ke liye koi Hunt-to-Me request nahi mili.
            </p>
            <Link
              href="/hunttome"
              className="inline-block mt-2 text-blue-600 hover:underline text-sm font-semibold"
            >
              Pehli request submit karein →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {requests.map((item) => (
              <div
                key={item.id}
                className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-5"
              >
                <div className="w-full md:w-36 h-36 shrink-0 bg-gray-100 rounded-lg overflow-hidden border flex items-center justify-center">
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

                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-gray-800">{item.productName}</h2>
                      <p className="text-xs text-gray-400">
                        Request #{item.id} • User: {item.userId} • Qty:{" "}
                        <strong className="text-gray-700">{item.quantity}</strong> •{" "}
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold border capitalize ${getStatusBadge(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </span>
                  </div>

                  {item.description && (
                    <p className="text-sm text-gray-600">{item.description}</p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2 border-t border-gray-100 text-xs text-gray-600">
                    <div>
                      <span className="font-semibold text-gray-800">Customer:</span> {item.name}
                      {item.companyName ? ` (${item.companyName})` : ""}
                    </div>
                    <div>
                      <span className="font-semibold text-gray-800">Phone:</span> {item.phone}
                    </div>
                    <div>
                      <span className="font-semibold text-gray-800">WhatsApp:</span> {item.whatsapp}
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3">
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
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}