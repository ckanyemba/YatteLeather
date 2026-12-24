"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { googleLogout } from "@react-oauth/google";
import { api, ApiError, tokenStore } from "@/lib/api";
import type { User } from "@/lib/types";

type AuthState = {
  user: User | null;
  loading: boolean;
  loginWithGoogle: (credential: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ user: User }>("/auth/me")
      .then((d) => setUser(d.user))
      .catch((e) => {
        // Only drop the saved login if the API rejected it, not on an outage or network error.
        if (e instanceof ApiError && e.status === 401) tokenStore.set(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const loginWithGoogle = useCallback(async (credential: string) => {
    const d = await api<{ user: User; token: string }>("/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
    });
    tokenStore.set(d.token);
    setUser(d.user);
  }, []);

  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    tokenStore.set(null);
    googleLogout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, loginWithGoogle, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
