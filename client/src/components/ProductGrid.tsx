import ProductCard from "@/components/ProductCard";
import type { ProductList } from "@/lib/types";

/** Product cards with the loading, error and empty states every listing needs. */
export default function ProductGrid({
  data,
  loading,
  error,
  empty,
  skeletons = 8,
}: {
  data: ProductList | null;
  loading: boolean;
  error: string;
  empty: string;
  skeletons?: number;
}) {
  if (error)
    return (
      <p role="alert" className="panel">
        We couldn&apos;t load the products. Please refresh the page to try again.
      </p>
    );
  if (data && data.items.length === 0) return <p className="panel">{empty}</p>;

  return (
    <div
      aria-busy={loading}
      className={`grid grid-cols-2 gap-x-4 gap-y-10 transition-opacity sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4 ${loading && data ? "opacity-50" : ""}`}
    >
      {data
        ? data.items.map((p) => <ProductCard key={p._id} product={p} />)
        : Array.from({ length: skeletons }, (_, i) => (
            <div key={i} aria-hidden>
              <div className="skeleton aspect-[4/5]" />
              <div className="skeleton mt-3 h-4 w-2/3" />
              <div className="skeleton mt-2 h-4 w-1/3" />
            </div>
          ))}
    </div>
  );
}
