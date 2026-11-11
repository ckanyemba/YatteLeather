"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import type { Product } from "@/lib/types";

export default function ProductView() {
  const { slug } = useParams<{ slug: string }>();
  const { data: product, loading, error } = useApi<Product>(`/products/${encodeURIComponent(slug)}`);
  const { add } = useCart();

  const [active, setActive] = useState(0);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (loading) return <p className="text-gray-500">Loading…</p>;
  if (error || !product)
    return (
      <p className="text-gray-600">
        {error || "Product not found."}{" "}
        <Link href="/shop" className="underline">
          Back to shop
        </Link>
      </p>
    );

  const needsSize = product.sizes.length > 0;
  const needsColor = product.colors.length > 0;
  const canAdd = product.stock > 0 && (!needsSize || size) && (!needsColor || color);

  const handleAdd = () => {
    add({
      productId: product._id,
      slug: product.slug,
      name: product.name,
      image: product.images[0]?.url,
      price: product.price,
      size: size || undefined,
      color: color || undefined,
      quantity: qty,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="grid gap-10 md:grid-cols-2">
      <div>
        <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-gray-100">
          {product.images[active] && (
            <Image
              src={product.images[active].url}
              alt={product.images[active].alt || product.name}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          )}
        </div>
        {product.images[active]?.credit && (
          <p className="mt-2 text-xs text-espresso/60">
            Photo by{" "}
            <a href={product.images[active].credit.url} target="_blank" rel="noreferrer" className="underline">
              {product.images[active].credit.name}
            </a>{" "}
            on{" "}
            <a
              href="https://unsplash.com/?utm_source=yatte_leather&utm_medium=referral"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              Unsplash
            </a>
          </p>
        )}
        {product.images.length > 1 && (
          <div className="mt-3 flex gap-2">
            {product.images.map((img, i) => (
              <button
                key={img.publicId}
                onClick={() => setActive(i)}
                className={`relative h-20 w-16 overflow-hidden rounded border-2 ${i === active ? "border-espresso" : "border-transparent"}`}
              >
                <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-6">
        <div>
          <p className="text-sm uppercase tracking-wide text-gray-500">{product.category}</p>
          <h1 className="text-3xl font-semibold">{product.name}</h1>
          <p className="mt-2 text-2xl">{formatPrice(product.price)}</p>
        </div>
        <p className="whitespace-pre-line text-gray-700">{product.description}</p>

        {needsSize && (
          <Picker label="Size" options={product.sizes} value={size} onChange={setSize} />
        )}
        {needsColor && (
          <Picker label="Colour" options={product.colors} value={color} onChange={setColor} />
        )}

        <div className="flex items-center gap-3">
          <input
            type="number"
            min={1}
            max={product.stock}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Math.min(product.stock, Number(e.target.value) || 1)))}
            className="input w-20"
          />
          <button className="btn" disabled={!canAdd} onClick={handleAdd}>
            {product.stock === 0 ? "Sold out" : added ? "Added ✓" : "Add to cart"}
          </button>
        </div>
        {product.stock > 0 && product.stock <= 5 && (
          <p className="text-sm text-saddle">Only {product.stock} left</p>
        )}
      </div>
    </div>
  );
}

function Picker({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            onClick={() => onChange(o)}
            className={`min-w-12 rounded-md border px-3 py-1.5 text-sm ${value === o ? "border-espresso bg-espresso text-cream" : "border-black/20 hover:border-espresso"}`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
