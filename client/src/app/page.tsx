"use client";

import Image from "next/image";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { CATEGORIES } from "@/lib/categories";
import { useApi } from "@/lib/useApi";
import type { ProductList } from "@/lib/types";

export default function Home() {
  const { data, loading, error } = useApi<ProductList>("/products?featured=true&limit=8");
  // Used only to pick a cover photo for each category tile.
  const { data: all } = useApi<ProductList>("/products?limit=48");

  const hero = data?.items.find((p) => p.images.length > 0)?.images[0];
  const coverFor = (slug: string) => all?.items.find((p) => p.category === slug && p.images[0])?.images[0];

  return (
    <div className="space-y-14">
      <section className="grid overflow-hidden rounded-2xl bg-espresso text-cream md:grid-cols-2">
        <div className="px-6 py-14 sm:px-12 sm:py-20">
          <p className="text-xs uppercase tracking-[0.35em] text-saddle-light">Handcrafted leather</p>
          <h1 className="mt-3 max-w-md font-serif text-4xl font-semibold leading-tight sm:text-5xl">
            Made to be carried for a lifetime.
          </h1>
          <p className="mt-4 max-w-sm text-cream/70">
            Full-grain bags, jackets, wallets, belts and shoes that only get better with age.
          </p>
          <Link href="/shop" className="btn mt-8 bg-saddle hover:bg-saddle-light hover:text-espresso">
            Shop the collection
          </Link>
        </div>
        <div className="relative hidden min-h-72 md:block">
          {hero && (
            <Image
              src={hero.url}
              alt={hero.alt || "Leather goods"}
              fill
              priority
              sizes="50vw"
              className="object-cover"
            />
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-serif text-2xl font-semibold">Shop by category</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((c) => {
            const cover = coverFor(c.slug);
            return (
              <Link
                key={c.slug}
                href={`/shop?category=${c.slug}`}
                className="group relative flex aspect-square items-end overflow-hidden rounded-lg bg-parchment"
              >
                {cover && (
                  <Image
                    src={cover.url}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}
                <span
                  className={`relative w-full px-3 py-2 text-center font-medium ${
                    cover ? "bg-espresso/70 text-cream" : "group-hover:text-saddle"
                  }`}
                >
                  {c.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-serif text-2xl font-semibold">Featured</h2>
        {loading && <p className="text-espresso/60">Loading…</p>}
        {error && <p className="text-red-600">Could not load products: {error}</p>}
        {data && data.items.length === 0 && <p className="text-espresso/60">No featured products yet.</p>}
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {data?.items.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>
    </div>
  );
}
