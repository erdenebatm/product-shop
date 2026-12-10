import type { Metadata, Viewport } from "next";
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
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
