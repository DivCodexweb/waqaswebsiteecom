"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";

const LIMITS = {
  productName: 100,
  description: 500,
  name: 80,
  companyName: 100,
  phone: 20,
  whatsapp: 20,
  email: 100,
  country: 60,
  town: 60,
  address: 200,
  addressTwo: 200,
  notes: 300,
};

export default function HuntToMePage() {
  const { data: session } = useSession();
  const activeUserId = ((session?.user as any)?.id as string) || "temp001";

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    productName: "",
    description: "",
    name: "",
    companyName: "",
    country: "Pakistan",
    address: "",
    addressTwo: "",
    town: "",
    phone: "",
    whatsapp: "",
    email: "",
    notes: "",
    quantity: "1",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const maxLen = LIMITS[name as keyof typeof LIMITS];
    if (maxLen && value.length > maxLen) return;

    setFormData({ ...formData, [name]: value });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setMessage({ type: "error", text: "Image size 5MB se kam hona chahiye." });
        return;
      }
      setImageFile(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const data = new FormData();
      data.append("userId", activeUserId);
      Object.entries(formData).forEach(([key, value]) => {
        data.append(key, value);
      });
      if (imageFile) {
        data.append("image", imageFile);
      }

      const res = await fetch("/api/user/hunttome", {
        method: "POST",
        body: data,
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || "Kuch ghalat ho gaya");
      }

      setMessage({ type: "success", text: "Aapki Hunt-to-Me request submit ho gayi hai!" });
      setFormData({
        productName: "",
        description: "",
        name: "",
        companyName: "",
        country: "Pakistan",
        address: "",
        addressTwo: "",
        town: "",
        phone: "",
        whatsapp: "",
        email: "",
        notes: "",
        quantity: "1",
      });
      setImageFile(null);
      setPreview(null);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 mt-45">
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-xl shadow-md border border-gray-100">
        <h1 className="text-2xl font-bold text-gray-800 mb-1">Hunt To Me - Product Request</h1>
        {/* <p className="text-xs text-gray-400 mb-2">
          User ID: <span className="font-mono font-semibold text-gray-600">{activeUserId}</span>
        </p> */}
        <p className="text-sm text-gray-500 mb-6">
          Enter the product details and your contact information.
        </p>

        {message && (
          <div
            className={`p-4 mb-6 rounded-lg text-sm font-medium ${
              message.type === "success"
                ? "bg-green-50 text-green-700 border border-green-200"
                : "bg-red-50 text-red-700 border border-red-200"
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Product Details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <div className="flex justify-between mb-1">
                <label className="text-sm font-medium text-gray-700">Product Name *</label>
                <span className="text-xs text-gray-400">
                  {formData.productName.length}/{LIMITS.productName}
                </span>
              </div>
              <input
                type="text"
                name="productName"
                maxLength={LIMITS.productName}
                required
                value={formData.productName}
                onChange={handleChange}
                placeholder="e.g. Nike Air Max 90"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Quantity *
              </label>
              <input
                type="number"
                name="quantity"
                min="1"
                max="1000"
                required
                value={formData.quantity}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <label className="text-sm font-medium text-gray-700">Product Description</label>
              <span className="text-xs text-gray-400">
                {formData.description.length}/{LIMITS.description}
              </span>
            </div>
            <textarea
              name="description"
              rows={3}
              maxLength={LIMITS.description}
              value={formData.description}
              onChange={handleChange}
              placeholder="Color, size, model ya koi aur detail likhein..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Product Image (Max 5MB)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-red-700 hover:file:bg-red-100"
            />
            {preview && (
              <img
                src={preview}
                alt="Preview"
                className="mt-3 h-32 w-32 object-cover rounded-lg border"
              />
            )}
          </div>

          <hr className="my-4" />

          {/* Customer Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between mb-1">
                <label className="text-sm font-medium text-gray-700">Customer Name *</label>
                <span className="text-xs text-gray-400">
                  {formData.name.length}/{LIMITS.name}
                </span>
              </div>
              <input
                type="text"
                name="name"
                maxLength={LIMITS.name}
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="Apna mukammal naam likhein"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label className="text-sm font-medium text-gray-700">Company Name</label>
                <span className="text-xs text-gray-400">
                  {formData.companyName.length}/{LIMITS.companyName}
                </span>
              </div>
              <input
                type="text"
                name="companyName"
                maxLength={LIMITS.companyName}
                value={formData.companyName}
                onChange={handleChange}
                placeholder="Optional"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                name="phone"
                maxLength={LIMITS.phone}
                required
                value={formData.phone}
                onChange={handleChange}
                placeholder="0300-1234567"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                WhatsApp Number *
              </label>
              <input
                type="tel"
                name="whatsapp"
                maxLength={LIMITS.whatsapp}
                required
                value={formData.whatsapp}
                onChange={handleChange}
                placeholder="0300-1234567"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email *
              </label>
              <input
                type="email"
                name="email"
                maxLength={LIMITS.email}
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Country *
              </label>
              <input
                type="text"
                name="country"
                maxLength={LIMITS.country}
                required
                value={formData.country}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                City / Town *
              </label>
              <input
                type="text"
                name="town"
                maxLength={LIMITS.town}
                required
                value={formData.town}
                onChange={handleChange}
                placeholder="e.g. Lahore"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <label className="text-sm font-medium text-gray-700">Complete Address *</label>
              <span className="text-xs text-gray-400">
                {formData.address.length}/{LIMITS.address}
              </span>
            </div>
            <input
              type="text"
              name="address"
              maxLength={LIMITS.address}
              required
              value={formData.address}
              onChange={handleChange}
              placeholder="House #, Street #, Area"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <label className="text-sm font-medium text-gray-700">Address Line 2</label>
              <span className="text-xs text-gray-400">
                {formData.addressTwo.length}/{LIMITS.addressTwo}
              </span>
            </div>
            <input
              type="text"
              name="addressTwo"
              maxLength={LIMITS.addressTwo}
              value={formData.addressTwo}
              onChange={handleChange}
              placeholder="Apartment, Landmark, etc. (Optional)"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <label className="text-sm font-medium text-gray-700">Additional Notes</label>
              <span className="text-xs text-gray-400">
                {formData.notes.length}/{LIMITS.notes}
              </span>
            </div>
            <textarea
              name="notes"
              rows={2}
              maxLength={LIMITS.notes}
              value={formData.notes}
              onChange={handleChange}
              placeholder="Delivery instructions ya koi aur note..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue bg-black hover:bg-red text-white font-semibold py-2.5 px-4 rounded-lg transition disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Submit Hunt Request"}
          </button>
        </form>
      </div>
    </div>
  );
}