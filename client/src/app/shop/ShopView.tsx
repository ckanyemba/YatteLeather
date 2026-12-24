"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import ProductGrid from "@/components/ProductGrid";
import { CATEGORIES } from "@/lib/categories";
import { useApi } from "@/lib/useApi";
import type { ProductList } from "@/lib/types";

export default function ShopView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState(params.get("q") ?? "");

  const category = params.get("category") ?? "";
  const sort = params.get("sort") ?? "newest";
  const page = Number(params.get("page") ?? 1);

  const query = new URLSearchParams({ sort, page: String(page), limit: "12" });
  if (category) query.set("category", category);
  if (params.get("q")) query.set("q", params.get("q")!);
  const { data, loading, error } = useApi<ProductList>(`/products?${query}`);

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!("page" in changes)) next.delete("page");
    router.push(`${pathname}?${next}`);
  };

  return (
    <div>
      <h1 className="page-title">{CATEGORIES.find((c) => c.slug === category)?.label ?? "All products"}</h1>

      <nav aria-label="Categories" className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
        {[{ slug: "", label: "All" }, ...CATEGORIES].map((c) => (
          <button
            key={c.slug}
            onClick={() => update({ category: c.slug })}
            aria-current={c.slug === category ? "page" : undefined}
            className={`min-h-10 shrink-0 rounded-md px-4 text-sm font-medium transition-colors ${c.slug === category ? "bg-espresso text-cream" : "bg-parchment hover:bg-sand"}`}
          >
            {c.label}
          </button>
        ))}
      </nav>

      <div className="mb-8 mt-4 flex flex-wrap items-center gap-3">
        <p className="order-last w-full text-sm text-espresso/70 sm:order-none sm:mr-auto sm:w-auto" aria-live="polite">
          {data && `${data.total} ${data.total === 1 ? "product" : "products"}`}
        </p>
        <form
          role="search"
          className="min-w-0 flex-1 sm:flex-none"
          onSubmit={(e) => {
            e.preventDefault();
            update({ q });
          }}
        >
          <input
            type="search"
            aria-label="Search products"
            className="input sm:w-60"
            placeholder="Search products"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </form>
        <select
          aria-label="Sort by"
          className="input w-auto"
          value={sort}
          onChange={(e) => update({ sort: e.target.value })}
        >
          <option value="newest">Newest</option>
          <option value="price">Price: low to high</option>
          <option value="-price">Price: high to low</option>
        </select>
      </div>

      <ProductGrid data={data} loading={loading} error={error} empty="No products match. Try another category or search." />

      {data && data.pages > 1 && (
        <div className="mt-12 flex justify-center gap-2">
          {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              onClick={() => update({ page: String(n) })}
              aria-label={`Page ${n}`}
              aria-current={n === page ? "page" : undefined}
              className={`h-11 w-11 rounded-md border text-sm ${n === page ? "border-espresso bg-espresso text-cream" : "border-espresso/20"}`}
            >
              {n}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
