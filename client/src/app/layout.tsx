import type { Metadata } from "next";
import { Cormorant_Garamond, Geist } from "next/font/google";
import Providers from "@/components/Providers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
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
      lang="en-ZA"
      className={`${geistSans.variable} ${cormorant.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Providers
          googleClientId={process.env.GOOGLE_CLIENT_ID || ""}
          currency={process.env.CURRENCY || "ZAR"}
        >
          <Navbar />
          <main className="page-grid flex-1 pt-10">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
