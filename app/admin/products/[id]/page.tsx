import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { getProductById } from "@/lib/product";
import { reservedBySize } from "@/lib/stock";
import { AdminShell } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Бүтээгдэхүүн засах — Админ", robots: { index: false } };

export default async function EditProduct({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ m?: string; e?: string }>;
}) {
  await requireAdmin();
  const [{ id }, { m, e }] = await Promise.all([params, searchParams]);
  const product = await getProductById(id);
  if (!product) notFound();
  const bySize = await reservedBySize(id);
  const reserved = bySize[""] ?? 0;
  const flash = m === "saved" ? "Хадгаллаа. Сайт дээр шууд шинэчлэгдсэн." : m === "new" ? "Шинэ бүтээгдэхүүн үүслээ. Мэдээллээ оруулаад Хадгална уу." : null;
  return (
    <AdminShell
      active="product"
      title={product.name}
      flash={flash}
      error={e || null}
      actions={<Link href="/admin/products" className="adm-link">‹ Жагсаалт</Link>}
    >
      <ProductForm
        product={product}
        stock={product.stock}
        reserved={reserved}
        reservedBySize={bySize}
        blobEnabled={!!process.env.BLOB_READ_WRITE_TOKEN}
      />
    </AdminShell>
  );
}
