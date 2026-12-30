const TOKEN_KEY = "yl_token";

// The API sets an httpOnly cookie, but browsers increasingly block cross-site
// cookies (client on Vercel, API elsewhere), so we also keep the token and send it as a Bearer header.
export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (t: string | null) => {
    try {
      if (t) localStorage.setItem(TOKEN_KEY, t);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {}
  },
};

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = typeof window !== "undefined" ? tokenStore.get() : null;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");

  // Same-origin: next.config.ts rewrites /api/* to the Express server (API_URL).
  const res = await fetch(`/api${path}`, { ...init, headers, credentials: "include" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.message || `Request failed (${res.status})`, res.status);
  return data as T;
}

// Set once by <Providers> from the server-only CURRENCY env var (see app/layout.tsx).
// Fixed en-ZA locale so server and browser render the same text: R 1 249,50
let currency = "ZAR";
export const setCurrency = (c: string) => {
  currency = c;
};
export const formatPrice = (n: number) =>
  new Intl.NumberFormat("en-ZA", { style: "currency", currency, currencyDisplay: "narrowSymbol" }).format(n);
