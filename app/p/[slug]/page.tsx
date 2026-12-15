import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug, getShop, listProducts, productImage } from "@/lib/product";
import ProductView from "../../ProductView";

// Хуудас бүрийг анх хандахад бэлдэж CDN-д хадгална; админд хадгалахад шинэчлэгдэнэ
export const revalidate = 600;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [p, shop] = await Promise.all([getProductBySlug(slug), getShop()]);
  if (!p) return { title: shop.shopName };
  return {
    title: `${p.name} — ${shop.shopName}`,
    description: p.tagline,
    openGraph: { title: p.name, description: p.tagline, images: [productImage(p)] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, shop, all] = await Promise.all([getProductBySlug(slug), getShop(), listProducts()]);
  if (!product) notFound();
  const otherCount = all.filter((p) => p.id !== product.id && p.active).length;
  return <ProductView product={product} shop={shop} variant="product" otherCount={otherCount} />;
}
