"use client";

import { useAuth } from "@/context/AuthContext";

export default function RequireAuth({
  children,
  admin = false,
}: {
  children: React.ReactNode;
  admin?: boolean;
}) {
  const { user, loading } = useAuth();
  if (loading) return <p className="py-10 text-center text-espresso/70">Loading…</p>;
  if (!user)
    return <p className="py-10 text-center text-espresso/70">Please sign in with Google (top right) to continue.</p>;
  if (admin && user.role !== "admin")
    return <p className="py-10 text-center text-espresso/70">This page is for store admins only.</p>;
  return <>{children}</>;
}
