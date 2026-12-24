import { Suspense } from "react";
import ProductView from "./ProductView";

export default function ProductPage() {
  return (
    <Suspense fallback={<p className="text-espresso/70">Loading…</p>}>
      <ProductView />
    </Suspense>
  );
}
