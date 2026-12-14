import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin-auth";
import { getProduct } from "@/lib/product";
import { getStock } from "@/lib/stock";
import { AdminShell } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Бүтээгдэхүүн — Админ", robots: { index: false } };

export default async function ProductPage({ searchParams }: { searchParams: Promise<{ m?: string; e?: string }> }) {
  await requireAdmin();
  const { m, e } = await searchParams;
  const [product, stock] = await Promise.all([getProduct(), getStock()]);
  return (
    <AdminShell active="product" title="Бүтээгдэхүүн" flash={m === "saved" ? "Хадгаллаа. Сайт дээр шууд шинэчлэгдсэн." : null} error={e || null}>
      <ProductForm product={product} stock={stock} blobEnabled={!!process.env.BLOB_READ_WRITE_TOKEN} />
    </AdminShell>
  );
}
