import { cache } from "react";
import { envProduct, envShop } from "./config";
import { getSetting } from "./settings";

export type Product = {
  name: string;
  tagline: string;
  description: string;
  price: number;
  oldPrice: number | null;
  features: string[];
  maxQty: number;
  imageId: string | null;
  active: boolean;
};

export type Shop = { shopName: string; contactPhone: string };

const defaults: Product = {
  name: envProduct.name,
  tagline: envProduct.tagline,
  description: envProduct.description,
  price: envProduct.price,
  oldPrice: envProduct.oldPrice,
  features: envProduct.features,
  maxQty: envProduct.maxQty,
  imageId: null,
  active: true,
};

/** Админаас хадгалсан бүтээгдэхүүн (байхгүй бол env-ийн анхдагч утга). Нэг хүсэлтэд нэг л удаа уншина. */
export const getProduct = cache(async (): Promise<Product> => {
  try {
    const saved = await getSetting<Partial<Product>>("product");
    return { ...defaults, ...(saved || {}) };
  } catch (e) {
    console.error("Бүтээгдэхүүн уншихад алдаа:", e);
    return defaults;
  }
});

export const getShop = cache(async (): Promise<Shop> => {
  try {
    const saved = await getSetting<Partial<Shop>>("shop");
    return { ...envShop, ...(saved || {}) };
  } catch {
    return envShop;
  }
});

export function productImage(p: Product) {
  if (p.imageId) return `/api/images/${p.imageId}`;
  return envProduct.imageUrl || "/product.svg";
}
