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

  if (loading) return <p className="text-espresso/70">Loading…</p>;
  if (error || !product)
    return (
      <p className="text-espresso/70">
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
    <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
      <nav aria-label="Breadcrumb" className="text-sm text-espresso/70 md:col-span-full md:-mb-4">
        <Link href="/shop" className="hover:text-saddle hover:underline">
          Shop
        </Link>
        <span aria-hidden className="px-2">
          /
        </span>
        <Link href={`/shop?category=${product.category}`} className="capitalize hover:text-saddle hover:underline">
          {product.category}
        </Link>
      </nav>
      <div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-parchment">
          {product.images[active] && (
            <Image
              src={product.images[active].url}
              alt={product.images[active].alt || product.name}
              fill
              preload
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
                aria-label={`Photo ${i + 1}`}
                aria-pressed={i === active}
                className={`relative h-20 w-16 overflow-hidden rounded border-2 ${i === active ? "border-espresso" : "border-transparent"}`}
              >
                <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="h-fit space-y-7 md:sticky md:top-28">
        <div>
          <h1 className="text-4xl sm:text-5xl">{product.name}</h1>
          <p className="mt-3 text-xl tabular-nums">{formatPrice(product.price)}</p>
        </div>
        <p className="max-w-prose whitespace-pre-line leading-relaxed text-espresso/85">{product.description}</p>

        {needsSize && (
          <Picker label="Size" options={product.sizes} value={size} onChange={setSize} />
        )}
        {needsColor && (
          <Picker label="Colour" options={product.colors} value={color} onChange={setColor} />
        )}

        <div className="flex items-center gap-3">
          <input
            type="number"
            aria-label="Quantity"
            min={1}
            max={product.stock}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Math.min(product.stock, Number(e.target.value) || 1)))}
            className="input w-20"
          />
          <button className="btn flex-1" disabled={!canAdd} onClick={handleAdd}>
            {product.stock === 0 ? "Sold out" : added ? "Added ✓" : "Add to cart"}
          </button>
        </div>
        {product.stock > 0 && !canAdd && (
          <p className="text-sm text-espresso/70">
            Choose a {[needsSize && !size && "size", needsColor && !color && "colour"].filter(Boolean).join(" and ")} to add
            this to your cart.
          </p>
        )}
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
    <div role="group" aria-label={label}>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            onClick={() => onChange(o)}
            aria-pressed={value === o}
            className={`min-h-11 min-w-12 rounded-md border px-4 text-sm ${value === o ? "border-espresso bg-espresso text-cream" : "border-espresso/25 hover:border-espresso"}`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
