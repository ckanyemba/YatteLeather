import type { NextConfig } from "next";

// Server-only: the browser calls /api on this site and Next.js forwards it to the Express API,
// so the API's address is never shipped to the browser.
if (process.env.VERCEL && !process.env.API_URL) {
  // Without this the rewrite falls back to localhost and every /api call 404s
  // with DNS_HOSTNAME_RESOLVED_PRIVATE.
  throw new Error("API_URL is not set. Add it in Vercel → Settings → Environment Variables, e.g. https://yatteserver.vercel.app");
}
const API_URL = (process.env.API_URL || "http://localhost:5000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
  partialPrefetching: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      // used by the sample products in server/src/seed.js
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
