import { cache } from "react";
import { envProduct, envShop } from "./config";
import { getSetting } from "./settings";
import { db, newProductId } from "./db";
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
  /** Размерууд (хоосон = размергүй, ерөнхий тоо ширхэгээр) */
  sizes: string[];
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
  sizes: [],
};

function normalize(p: Partial<Product>): Product {
  const merged = { ...defaults, ...(p || {}) } as Product;
  const media =
    Array.isArray(merged.media) && merged.media.length ? merged.media : merged.imageId ? [{ type: "image" as const, id: merged.imageId }] : [];
  return { ...merged, media, imageId: null };
}

export type Placement = "home" | "other";

/** Өгөгдлийн сан дахь бүтээгдэхүүн */
export type ProductRow = Product & {
  id: string;
  slug: string;
  placement: Placement;
  sort: number;
  /** Үлдэгдэл (null = хязгааргүй). Размертэй бол ашиглахгүй */
  stock: number | null;
  /** Размер бүрийн үлдэгдэл (байхгүй/null = хязгааргүй) */
  sizeStock: Record<string, number | null>;
};

type DbRow = {
  id: string; slug: string; placement: string; sort: number; stock: number | null;
  size_stock: Record<string, number | null> | null; data: Partial<Product>;
};

const fromRow = (r: DbRow): ProductRow => ({
  ...normalize(r.data),
  id: r.id,
  slug: r.slug,
  placement: r.placement === "home" ? "home" : "other",
  sort: r.sort,
  stock: r.stock,
  sizeStock: r.size_stock || {},
});

/** Бүх (устгаагүй) бүтээгдэхүүн: нүүр хуудасных эхэндээ, дараа нь эрэмбээр */
export const listProducts = cache(async (): Promise<ProductRow[]> => {
  try {
    const sql = await db();
    const rows = (await sql`
      SELECT id, slug, placement, sort, stock, size_stock, data FROM products
      WHERE NOT deleted ORDER BY (placement = 'home') DESC, sort, created_at`) as DbRow[];
    return rows.map(fromRow);
  } catch (e) {
    console.error("Бүтээгдэхүүн уншихад алдаа:", e);
    return [];
  }
});

export const getProductById = cache(async (id: string): Promise<ProductRow | null> => {
  return (await listProducts()).find((p) => p.id === id) ?? null;
});

export const getProductBySlug = cache(async (slug: string): Promise<ProductRow | null> => {
  return (await listProducts()).find((p) => p.slug === slug) ?? null;
});

/** Нүүр хуудасны бүтээгдэхүүн (байхгүй бол эхний бүтээгдэхүүн) */
export const getHomeProduct = cache(async (): Promise<ProductRow | null> => {
  const all = await listProducts();
  return all.find((p) => p.placement === "home") ?? all[0] ?? null;
});

/** Хуучин кодтой нийцүүлэх: нүүр хуудасны бүтээгдэхүүн (байхгүй бол анхдагч утга) */
export const getProduct = cache(async (): Promise<Product> => (await getHomeProduct()) ?? defaults);

export async function saveProductRow(id: string, data: Product, placement: Placement) {
  const sql = await db();
  if (placement === "home") {
    // Нүүр хуудсанд нэг л бүтээгдэхүүн байна
    await sql`UPDATE products SET placement = 'other' WHERE placement = 'home' AND id <> ${id}`;
  }
  await sql`UPDATE products SET data = ${JSON.stringify(data)}::jsonb, placement = ${placement}, updated_at = now() WHERE id = ${id}`;
}

export async function createProductRow(): Promise<string> {
  const sql = await db();
  const id = newProductId();
  const hasHome = (await sql`SELECT 1 FROM products WHERE placement = 'home' AND NOT deleted LIMIT 1`) as unknown[];
  const sort = ((await sql`SELECT coalesce(max(sort), 0) + 1 AS n FROM products`) as { n: number }[])[0]?.n ?? 1;
  const data: Product = { ...defaults, name: "Шинэ бүтээгдэхүүн", tagline: "", description: "", features: [], promoBuy: 0, promoFree: 0 };
  await sql`
    INSERT INTO products (id, slug, placement, sort, stock, data)
    VALUES (${id}, ${id}, ${hasHome.length ? "other" : "home"}, ${sort}, NULL, ${JSON.stringify(data)}::jsonb)`;
  return id;
}

/** Зөөлөн устгал: захиалгын түүх (product_id) хадгалагдана */
export async function deleteProductRow(id: string) {
  const sql = await db();
  await sql`UPDATE products SET deleted = true, placement = 'other', updated_at = now() WHERE id = ${id}`;
}

/** Эрэмбэ солих: dir = -1 (дээш) / 1 (доош) */
export async function moveProductRow(id: string, dir: number) {
  const all = (await listProducts()).filter((p) => p.placement === "other");
  const i = all.findIndex((p) => p.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= all.length) return;
  const sql = await db();
  await sql`UPDATE products SET sort = ${j} WHERE id = ${all[i].id}`;
  await sql`UPDATE products SET sort = ${i} WHERE id = ${all[j].id}`;
  for (let k = 0; k < all.length; k++) if (k !== i && k !== j) await sql`UPDATE products SET sort = ${k} WHERE id = ${all[k].id}`;
}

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

