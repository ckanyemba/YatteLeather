"use client";

import Link from "next/link";
import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

export default function Navbar() {
  const { user, loading, loginWithGoogle, logout } = useAuth();
  const { count } = useCart();
  const [error, setError] = useState("");

  return (
    <header className="sticky top-0 z-20 border-b border-espresso/10 bg-cream/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex flex-col items-center leading-none" aria-label="Yatte Leather home">
          <span className="font-serif text-2xl font-semibold tracking-[0.25em]">YATTE</span>
          <span className="mt-0.5 text-[0.6rem] tracking-[0.45em] text-saddle">LEATHER</span>
        </Link>

        <div className="flex items-center gap-5 text-sm font-medium">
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
            Cart{count > 0 && <span className="ml-1 rounded-full bg-saddle px-2 py-0.5 text-xs text-white">{count}</span>}
          </Link>

          {loading ? null : user ? (
            <div className="flex items-center gap-2">
              {user.avatar && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.avatar} alt="" className="h-8 w-8 rounded-full" referrerPolicy="no-referrer" />
              )}
              <button onClick={logout} className="text-gray-600 hover:text-black">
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
              {error && <span className="text-xs text-red-600">{error}</span>}
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
