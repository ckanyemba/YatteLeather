import type { Metadata } from "next";
import { Cormorant_Garamond, Geist, Geist_Mono } from "next/font/google";
import Providers from "@/components/Providers";
import Navbar from "@/components/Navbar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Yatte Leather",
  description: "Handcrafted leather bags, jackets, wallets, belts and shoes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Providers
          googleClientId={process.env.GOOGLE_CLIENT_ID || ""}
          currency={process.env.CURRENCY || "ZAR"}
        >
          <Navbar />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
          <footer className="border-t border-espresso/10 py-6 text-center text-sm text-espresso/60">
            <p>© Yatte Leather</p>
            <p className="mt-1 text-xs">
              Sample product photos from{" "}
              <a
                href="https://unsplash.com/?utm_source=yatte_leather&utm_medium=referral"
                className="underline hover:text-saddle"
                target="_blank"
                rel="noreferrer"
              >
                Unsplash
              </a>
            </p>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
