import { Suspense } from "react";
import ShopView from "./ShopView";

export default function ShopPage() {
  return (
    <Suspense fallback={<p className="text-gray-500">Loading…</p>}>
      <ShopView />
    </Suspense>
  );
}
