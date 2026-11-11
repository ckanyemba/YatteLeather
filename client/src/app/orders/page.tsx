"use client";

import RequireAuth from "@/components/RequireAuth";
import { formatPrice } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import type { Order } from "@/lib/types";

export default function OrdersPage() {
  return (
    <RequireAuth>
      <MyOrders />
    </RequireAuth>
  );
}

function MyOrders() {
  const { data, loading, error } = useApi<Order[]>("/orders/mine");

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">My orders</h1>
      {loading && <p className="text-gray-500">Loading…</p>}
      {error && <p className="text-red-600">{error}</p>}
      {data?.length === 0 && <p className="text-gray-500">You have no orders yet.</p>}
      <div className="space-y-4">
        {data?.map((o) => (
          <div key={o._id} className="rounded-lg border border-black/10 p-4">
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <span className="font-medium">#{o._id.slice(-6).toUpperCase()}</span>
              <span className="text-gray-500">{new Date(o.createdAt).toLocaleString()}</span>
              <span className="rounded bg-parchment px-2 py-0.5 capitalize text-saddle-dark">{o.status}</span>
              <span className="font-semibold">{formatPrice(o.total)}</span>
            </div>
            <ul className="mt-3 text-sm text-gray-700">
              {o.items.map((i, idx) => (
                <li key={idx}>
                  {i.quantity} × {i.name} {[i.size, i.color].filter(Boolean).join(" / ")}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
