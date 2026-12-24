"use client";

import { useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import ProductForm from "./ProductForm";
import { api, formatPrice } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import type { Order, Product, ProductList } from "@/lib/types";

export default function AdminPage() {
  return (
    <RequireAuth admin>
      <Admin />
    </RequireAuth>
  );
}

function Admin() {
  const [tab, setTab] = useState<"products" | "orders">("products");
  return (
    <div>
      <h1 className="mb-4 page-title">Admin</h1>
      <div className="mb-6 flex gap-2">
        {(["products", "orders"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-md px-4 py-2 text-sm capitalize ${tab === t ? "bg-espresso text-cream" : "border border-espresso/25"}`}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "products" ? <Products /> : <Orders />}
    </div>
  );
}

function Products() {
  const { data, loading, error, reload } = useApi<ProductList>("/products?limit=48");
  const [editing, setEditing] = useState<Product | "new" | null>(null);

  const remove = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"? Its images will be removed from Cloudinary.`)) return;
    try {
      await api(`/products/${p._id}`, { method: "DELETE" });
      reload();
    } catch (e) {
      alert((e as Error).message);
    }
  };

  if (editing)
    return (
      <ProductForm
        product={editing === "new" ? undefined : editing}
        onDone={() => {
          setEditing(null);
          reload();
        }}
        onCancel={() => setEditing(null)}
      />
    );

  return (
    <div>
      <button className="btn mb-4" onClick={() => setEditing("new")}>
        + New product
      </button>
      {loading && <p className="text-espresso/70">Loading…</p>}
      {error && <p className="text-red-700">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-espresso/15 text-espresso/70">
            <tr>
              <th className="py-2">Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Featured</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data?.items.map((p) => (
              <tr key={p._id} className="border-b border-espresso/10">
                <td className="py-2 font-medium">{p.name}</td>
                <td className="capitalize">{p.category}</td>
                <td>{formatPrice(p.price)}</td>
                <td>{p.stock}</td>
                <td>{p.featured ? "Yes" : ""}</td>
                <td className="space-x-3 text-right">
                  <button className="underline" onClick={() => setEditing(p)}>
                    Edit
                  </button>
                  <button className="text-red-700 underline" onClick={() => remove(p)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const STATUSES: Order["status"][] = ["pending", "paid", "shipped", "delivered", "cancelled"];

function Orders() {
  const { data, loading, error, setData } = useApi<Order[]>("/orders");

  const setStatus = async (id: string, status: Order["status"]) => {
    try {
      const updated = await api<Order>(`/orders/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setData((prev) => prev?.map((o) => (o._id === id ? { ...o, status: updated.status } : o)) ?? null);
    } catch (e) {
      alert((e as Error).message);
    }
  };

  return (
    <div className="overflow-x-auto">
      {loading && <p className="text-espresso/70">Loading…</p>}
      {error && <p className="text-red-700">{error}</p>}
      {data?.length === 0 && <p className="text-espresso/70">No orders yet.</p>}
      <table className="w-full text-left text-sm">
        <thead className="border-b border-espresso/15 text-espresso/70">
          <tr>
            <th className="py-2">Order</th>
            <th>Customer</th>
            <th>Date</th>
            <th>Items</th>
            <th>Total</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {data?.map((o) => (
            <tr key={o._id} className="border-b border-espresso/10 align-top">
              <td className="py-2 font-medium">#{o._id.slice(-6).toUpperCase()}</td>
              <td>
                {typeof o.user === "object" ? o.user.name : ""}
                <div className="text-xs text-espresso/70">
                  {o.shippingAddress.city}, {o.shippingAddress.country}
                </div>
              </td>
              <td>{new Date(o.createdAt).toLocaleDateString()}</td>
              <td>{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
              <td>{formatPrice(o.total)}</td>
              <td>
                <select
                  className="input py-1"
                  value={o.status}
                  onChange={(e) => setStatus(o._id, e.target.value as Order["status"])}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
