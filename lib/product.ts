import { cache } from "react";
import { envProduct, envShop } from "./config";
import { getSetting } from "./settings";
import { ytThumb, type Media } from "./media";

export * from "./media";

export type Product = {
  name: string;
  tagline: string;
  description: string;
  price: number;
  oldPrice: number | null;
  features: string[];
  maxQty: number;
  /** Хуучин хувилбарын ганц зураг (media руу автоматаар шилжинэ) */
  imageId: string | null;
  media: Media[];
  active: boolean;
  /** Урамшуулал: promoBuy авбал promoFree үнэгүй (0 = унтраасан) */
  promoBuy: number;
  promoFree: number;
  /** Нөөц дуусахад урьдчилан захиалга авах эсэх, ирэх хугацааны тайлбар */
  preorderEnabled: boolean;
  preorderNote: string;
};

export type Shop = { shopName: string; contactPhone: string; notifyEmail: string; emailFrom: string };

const defaults: Product = {
  name: envProduct.name,
  tagline: envProduct.tagline,
  description: envProduct.description,
  price: envProduct.price,
  oldPrice: envProduct.oldPrice,
  features: envProduct.features,
  maxQty: envProduct.maxQty,
  imageId: null,
  media: [],
  active: true,
  promoBuy: 2,
  promoFree: 1,
  preorderEnabled: true,
  preorderNote: "",
};

function normalize(p: Product): Product {
  const media = Array.isArray(p.media) && p.media.length ? p.media : p.imageId ? [{ type: "image" as const, id: p.imageId }] : [];
  return { ...p, media, imageId: null };
}

/** Админаас хадгалсан бүтээгдэхүүн (байхгүй бол env-ийн анхдагч утга). Нэг хүсэлтэд нэг л удаа уншина. */
export const getProduct = cache(async (): Promise<Product> => {
  try {
    const saved = await getSetting<Partial<Product>>("product");
    return normalize({ ...defaults, ...(saved || {}) });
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
    return { ...envShop };
  }
});

/** Үндсэн (OG, самбарын) зураг: эхний зураг, байхгүй бол YouTube-ийн зураг, эсвэл анхдагч */
export function productImage(p: Product) {
  const img = p.media.find((m) => m.type === "image");
  if (img && img.type === "image") return `/api/images/${img.id}`;
  const yt = p.media.find((m) => m.type === "youtube");
  if (yt && yt.type === "youtube") return ytThumb(yt.id);
  return envProduct.imageUrl || "/product.svg";
}

