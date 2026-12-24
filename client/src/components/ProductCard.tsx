import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/api";
import type { Product } from "@/lib/types";

const SIZES = "(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 300px";

export default function ProductCard({ product }: { product: Product }) {
  const [front, back] = product.images;
  const soldOut = product.stock === 0;
  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-parchment">
        {front ? (
          <Image src={front.url} alt={front.alt || product.name} fill sizes={SIZES} className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-espresso/60">Photo coming soon</div>
        )}
        {back && (
          <Image
            src={back.url}
            alt=""
            fill
            sizes={SIZES}
            className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />
        )}
        {soldOut && (
          <span className="absolute left-3 top-3 rounded bg-espresso px-2.5 py-1 text-xs font-medium text-cream">
            Sold out
          </span>
        )}
      </div>
      <h3 className="mt-3 font-medium underline-offset-4 group-hover:underline">{product.name}</h3>
      <p className={`mt-0.5 text-sm tabular-nums ${soldOut ? "text-espresso/60" : "text-espresso/80"}`}>
        {formatPrice(product.price)}
      </p>
    </Link>
  );
}
