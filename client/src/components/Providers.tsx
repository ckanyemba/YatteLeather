"use client";

import { GoogleOAuthProvider } from "@react-oauth/google";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { setCurrency } from "@/lib/api";

// Values come from server-only env vars read in app/layout.tsx (no NEXT_PUBLIC_ variables).
export default function Providers({
  googleClientId,
  currency,
  children,
}: {
  googleClientId: string;
  currency: string;
  children: React.ReactNode;
}) {
  setCurrency(currency);
  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <AuthProvider>
        <CartProvider>{children}</CartProvider>
      </AuthProvider>
    </GoogleOAuthProvider>
  );
}
