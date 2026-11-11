"use client";

import Image from "next/image";
import Link from "next/link";
import { cartKey, useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/api";

export default function CartPage() {
  const { items, subtotal, setQuantity, remove } = useCart();

  if (items.length === 0)
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-semibold">Your cart is empty</h1>
        <Link href="/shop" className="btn mt-6">
          Continue shopping
        </Link>
      </div>
    );

  return (
    <div className="grid gap-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="mb-6 text-2xl font-semibold">Cart</h1>
        <ul className="divide-y divide-black/10">
          {items.map((i) => {
            const key = cartKey(i);
            return (
              <li key={key} className="flex gap-4 py-4">
                <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded bg-gray-100">
                  {i.image && <Image src={i.image} alt="" fill sizes="80px" className="object-cover" />}
                </div>
                <div className="flex-1">
                  <Link href={`/product/${i.slug}`} className="font-medium hover:underline">
                    {i.name}
                  </Link>
                  <p className="text-sm text-gray-500">{[i.size, i.color].filter(Boolean).join(" · ")}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <input
                      type="number"
                      min={1}
                      value={i.quantity}
                      onChange={(e) => setQuantity(key, Number(e.target.value) || 1)}
                      className="input w-16"
                    />
                    <button onClick={() => remove(key)} className="text-sm text-gray-500 hover:text-red-600">
                      Remove
                    </button>
                  </div>
                </div>
                <p className="font-medium">{formatPrice(i.price * i.quantity)}</p>
              </li>
            );
          })}
        </ul>
      </div>
      <aside className="h-fit rounded-lg border border-black/10 p-6">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span className="font-semibold">{formatPrice(subtotal)}</span>
        </div>
        <p className="mt-1 text-xs text-gray-500">Final prices are confirmed at checkout.</p>
        <Link href="/checkout" className="btn mt-6 w-full">
          Checkout
        </Link>
      </aside>
    </div>
  );
}
