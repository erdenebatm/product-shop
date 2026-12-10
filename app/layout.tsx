import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";
import { getProduct, getShop, productImage } from "@/lib/product";

const site =
  process.env.APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export async function generateMetadata(): Promise<Metadata> {
  const [product, shop] = await Promise.all([getProduct(), getShop()]);
  return {
    metadataBase: new URL(site),
    title: `${product.name} — ${shop.shopName}`,
    description: product.tagline,
    openGraph: { title: product.name, description: product.tagline, images: [productImage(product)] },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0e1b2e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mn">
      <body>{children}</body>
    </html>
  );
}
