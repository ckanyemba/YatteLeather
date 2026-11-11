"use client";

import Link from "next/link";
import { useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { api, formatPrice } from "@/lib/api";
import type { Order, ShippingAddress } from "@/lib/types";

const fields: { name: keyof ShippingAddress; label: string; required?: boolean }[] = [
  { name: "fullName", label: "Full name", required: true },
  { name: "phone", label: "Phone", required: true },
  { name: "line1", label: "Address line 1", required: true },
  { name: "line2", label: "Address line 2" },
  { name: "city", label: "City", required: true },
  { name: "postalCode", label: "Postal code", required: true },
  { name: "country", label: "Country", required: true },
];

export default function CheckoutPage() {
  return (
    <RequireAuth>
      <Checkout />
    </RequireAuth>
  );
}

function Checkout() {
  const { user } = useAuth();
  const { items, subtotal, clear } = useCart();
  const [address, setAddress] = useState<ShippingAddress>({
    fullName: user?.name ?? "",
    phone: "",
    line1: "",
    city: "",
    postalCode: "",
    country: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<Order | null>(null);

  if (order)
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-semibold">Thank you! 🎉</h1>
        <p className="mt-2 text-gray-600">
          Order #{order._id.slice(-6).toUpperCase()} placed — total {formatPrice(order.total)}.
        </p>
        <Link href="/orders" className="btn mt-6">
          View my orders
        </Link>
      </div>
    );

  if (items.length === 0)
    return (
      <p className="py-10 text-center text-gray-600">
        Your cart is empty.{" "}
        <Link href="/shop" className="underline">
          Go shopping
        </Link>
      </p>
    );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const created = await api<Order>("/orders", {
        method: "POST",
        body: JSON.stringify({
          items: items.map(({ productId, quantity, size, color }) => ({ productId, quantity, size, color })),
          shippingAddress: address,
        }),
      });
      clear();
      setOrder(created);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-10 md:grid-cols-3">
      <div className="space-y-4 md:col-span-2">
        <h1 className="text-2xl font-semibold">Shipping details</h1>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) => (
            <label key={f.name} className={f.name.startsWith("line") ? "sm:col-span-2" : ""}>
              <span className="mb-1 block text-sm">{f.label}</span>
              <input
                className="input"
                required={f.required}
                value={address[f.name] ?? ""}
                onChange={(e) => setAddress({ ...address, [f.name]: e.target.value })}
              />
            </label>
          ))}
        </div>
      </div>
      <aside className="h-fit space-y-3 rounded-lg border border-black/10 p-6">
        <h2 className="font-semibold">Order summary</h2>
        {items.map((i) => (
          <div key={`${i.productId}${i.size}${i.color}`} className="flex justify-between text-sm">
            <span>
              {i.quantity} × {i.name}
            </span>
            <span>{formatPrice(i.price * i.quantity)}</span>
          </div>
        ))}
        <div className="flex justify-between border-t border-black/10 pt-3 font-semibold">
          <span>Total</span>
          <span>{formatPrice(subtotal)}</span>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn w-full" disabled={submitting}>
          {submitting ? "Placing order…" : "Place order"}
        </button>
        <p className="text-xs text-gray-500">Payment is collected on delivery / confirmed by the store.</p>
      </aside>
    </form>
  );
}
