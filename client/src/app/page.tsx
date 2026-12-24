"use client";

import Image from "next/image";
import Link from "next/link";
import ProductGrid from "@/components/ProductGrid";
import BeltViewer from "@/components/belt/BeltViewer";
import { CATEGORIES } from "@/lib/categories";
import { useApi } from "@/lib/useApi";
import type { ProductList } from "@/lib/types";

export default function Home() {
  const { data, loading, error } = useApi<ProductList>("/products?featured=true&limit=8");
  // Used only to pick a cover photo for each category tile.
  const { data: all } = useApi<ProductList>("/products?limit=48");

  const coverFor = (slug: string) => all?.items.find((p) => p.category === slug && p.images[0])?.images[0];

  return (
    <>
      <section className="full-bleed page-grid -mt-10 bg-sand">
        <div className="grid items-center lg:min-h-[min(44rem,calc(100svh-5rem))] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="pt-12 lg:py-16">
            <h1 className="text-5xl leading-[1.02] sm:text-6xl xl:text-7xl">Made to be carried for a lifetime.</h1>
            <p className="mt-6 max-w-md text-lg text-espresso/80">
              Full-grain bags, jackets, wallets, belts and shoes that only get better with age.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shop" className="btn">
                Shop the collection
              </Link>
              <Link href="/shop?category=belts" className="btn-outline">
                See the belts
              </Link>
            </div>
          </div>
          <div className="h-[26rem] sm:h-[32rem] lg:-mr-8 lg:h-full lg:min-h-[36rem]">
            <BeltViewer />
          </div>
        </div>
      </section>

      <section className="pt-20">
        <h2 className="text-3xl sm:text-4xl">Shop by category</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          {CATEGORIES.map((c, i) => {
            const cover = coverFor(c.slug);
            // The first and last tiles are wide, which fills a four-column, two-row grid with six categories.
            const wide = i === 0 || i === CATEGORIES.length - 1;
            return (
              <Link
                key={c.slug}
                href={`/shop?category=${c.slug}`}
                className={`group relative flex h-44 items-end overflow-hidden rounded-lg bg-parchment sm:h-64 ${wide ? "md:col-span-2" : ""}`}
              >
                {cover && (
                  <>
                    <Image
                      src={cover.url}
                      alt=""
                      fill
                      sizes={`(max-width: 768px) 50vw, ${wide ? "600px" : "300px"}`}
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                    <span className="absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-espresso/80 to-transparent" />
                  </>
                )}
                <span className={`relative p-4 font-serif text-2xl font-semibold sm:p-5 sm:text-3xl ${cover ? "text-cream" : ""}`}>
                  {c.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="pt-20">
        <div className="mb-6 flex items-baseline justify-between gap-4">
          <h2 className="text-3xl sm:text-4xl">Featured pieces</h2>
          <Link href="/shop" className="shrink-0 text-sm font-medium underline underline-offset-4 hover:text-saddle">
            View all
          </Link>
        </div>
        <ProductGrid data={data} loading={loading} error={error} empty="No featured pieces yet." skeletons={4} />
      </section>
    </>
  );
}
