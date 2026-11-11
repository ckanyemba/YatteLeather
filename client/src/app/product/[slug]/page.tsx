import { Suspense } from "react";
import ProductView from "./ProductView";

export default function ProductPage() {
  return (
    <Suspense fallback={<p className="text-gray-500">Loading…</p>}>
      <ProductView />
    </Suspense>
  );
}
