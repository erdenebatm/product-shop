import type { Metadata, Viewport } from "next";
import "./globals.css";
import { product } from "@/lib/config";

const site = process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: `${product.name} — ${product.shopName}`,
  description: product.tagline,
  openGraph: { title: product.name, description: product.tagline, images: [product.imageUrl] },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0f172a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mn">
      <body>{children}</body>
    </html>
  );
}
