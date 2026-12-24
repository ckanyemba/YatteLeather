import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";

const link = "inline-block py-1.5 text-cream/75 hover:text-cream";

export default function Footer() {
  return (
    <footer className="page-grid mt-24 bg-espresso text-cream">
      <div className="grid gap-10 py-14 text-sm sm:grid-cols-[2fr_2fr_1fr]">
        <div>
          <p className="font-serif text-2xl font-semibold tracking-[0.25em]">YATTE</p>
          <p className="mt-3 max-w-60 text-cream/75">Handcrafted leather bags, jackets, wallets, belts and shoes.</p>
        </div>
        <nav aria-label="Categories">
          <h2 className="mb-2 font-serif text-lg">Shop</h2>
          <ul className="grid grid-cols-2">
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link href={`/shop?category=${c.slug}`} className={link}>
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Your account">
          <h2 className="mb-2 font-serif text-lg">Your account</h2>
          <ul>
            <li>
              <Link href="/cart" className={link}>
                Cart
              </Link>
            </li>
            <li>
              <Link href="/orders" className={link}>
                Orders
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="flex flex-wrap justify-between gap-2 border-t border-cream/15 py-5 text-xs text-cream/65">
        <p>© Yatte Leather</p>
        <p>
          Sample product photos from{" "}
          <a
            href="https://unsplash.com/?utm_source=yatte_leather&utm_medium=referral"
            className="underline hover:text-cream"
            target="_blank"
            rel="noreferrer"
          >
            Unsplash
          </a>
        </p>
      </div>
    </footer>
  );
}
