"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import ProductCard from "@/components/ProductCard";
import { CATEGORY_SLUGS } from "@/lib/categories";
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
      <div className="mb-6 flex flex-wrap items-end gap-3">
        <h1 className="mr-auto text-2xl font-semibold capitalize">{category || "All products"}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ q });
          }}
        >
          <input className="input w-56" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
        </form>
        <select className="input w-auto" value={category} onChange={(e) => update({ category: e.target.value })}>
          <option value="">All categories</option>
          {(data?.categories ?? CATEGORY_SLUGS).map((c) => (
            <option key={c} value={c} className="capitalize">
              {c}
            </option>
          ))}
        </select>
        <select className="input w-auto" value={sort} onChange={(e) => update({ sort: e.target.value })}>
          <option value="newest">Newest</option>
          <option value="price">Price: low to high</option>
          <option value="-price">Price: high to low</option>
        </select>
      </div>

      {loading && <p className="text-gray-500">Loading…</p>}
      {error && <p className="text-red-600">{error}</p>}
      {data && data.items.length === 0 && <p className="text-gray-500">No products found.</p>}

      <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
        {data?.items.map((p) => <ProductCard key={p._id} product={p} />)}
      </div>

      {data && data.pages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
          {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              onClick={() => update({ page: String(n) })}
              className={`h-9 w-9 rounded-md border text-sm ${n === page ? "border-espresso bg-espresso text-cream" : "border-espresso/20"}`}
            >
              {n}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
