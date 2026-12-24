"use client";

import Link from "next/link";
import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { CATEGORIES } from "@/lib/categories";

export default function Navbar() {
  const { user, loading, loginWithGoogle, logout } = useAuth();
  const { count } = useCart();
  const [error, setError] = useState("");

  return (
    <header className="page-grid sticky top-0 z-20 border-b border-espresso/10 bg-cream/95 backdrop-blur">
      <nav className="flex min-h-16 flex-wrap items-center justify-between gap-x-8 gap-y-2 py-3">
        <Link href="/" className="flex flex-col items-center leading-none" aria-label="Yatte Leather home">
          <span className="font-serif text-2xl font-semibold tracking-[0.25em]">YATTE</span>
          <span className="mt-0.5 text-[0.6rem] tracking-[0.45em] text-saddle">LEATHER</span>
        </Link>

        <div className="mr-auto hidden items-center gap-6 text-sm font-medium lg:flex">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/shop?category=${c.slug}`} className="py-2 hover:text-saddle">
              {c.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 text-sm font-medium [&_a]:py-2">
          <Link href="/shop" className="hover:text-saddle">
            Shop
          </Link>
          {user && (
            <Link href="/orders" className="hover:text-saddle">
              Orders
            </Link>
          )}
          {user?.role === "admin" && (
            <Link href="/admin" className="hover:text-saddle">
              Admin
            </Link>
          )}
          <Link href="/cart" className="hover:text-saddle">
            Cart{count > 0 && <span className="ml-1.5 rounded-full bg-saddle px-2 py-0.5 text-xs tabular-nums text-white">{count}</span>}
          </Link>

          {loading ? null : user ? (
            <div className="flex items-center gap-2">
              {user.avatar && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.avatar} alt="" className="h-8 w-8 rounded-full" referrerPolicy="no-referrer" />
              )}
              <button onClick={logout} className="text-espresso/70 hover:text-espresso">
                Sign out
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-end">
              <GoogleLogin
                size="medium"
                onSuccess={(r) => {
                  setError("");
                  if (r.credential) loginWithGoogle(r.credential).catch((e) => setError(e.message));
                }}
                onError={() => setError("Google sign-in failed")}
              />
              {error && <span className="text-xs text-red-700">{error}</span>}
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
