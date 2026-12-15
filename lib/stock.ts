import { cache } from "react";
import { db } from "./db";

/**
 * Үлдэгдэл: размергүй бол products.stock, размертэй бол products.size_stock[размер] (null/байхгүй = хязгааргүй).
 * Бүтээгдэхүүний мэдээлэл (data)-аас ТУСДАА багана тул төлбөрөөр хасагдах ба админ засварлах нь бие биеэ дарж бичихгүй.
 */
export async function setStock(productId: string, n: number | null) {
  const sql = await db();
  await sql`UPDATE products SET stock = ${n}, updated_at = now() WHERE id = ${productId}`;
}

export async function setSizeStock(productId: string, size: string, n: number | null) {
  const sql = await db();
  if (n === null) await sql`UPDATE products SET size_stock = size_stock - ${size}::text, updated_at = now() WHERE id = ${productId}`;
  else
    await sql`UPDATE products SET size_stock = jsonb_set(size_stock, ARRAY[${size}]::text[], to_jsonb(${n}::int)), updated_at = now() WHERE id = ${productId}`;
}

/** Жагсаалтад байхгүй болсон размерын үлдэгдлийг цэвэрлэнэ */
export async function pruneSizeStock(productId: string, keep: string[]) {
  const sql = await db();
  await sql`
    UPDATE products SET size_stock = coalesce(
      (SELECT jsonb_object_agg(k, v) FROM jsonb_each(size_stock) AS e(k, v) WHERE k = ANY(${keep})), '{}'::jsonb)
    WHERE id = ${productId}`;
}

/** Төлбөр төлөгдмөгц / хүргэлтэнд гаргахад хасна (атомаар). Хянахгүй бол null. */
export async function consumeStock(productId: string, units: number, size?: string | null): Promise<number | null> {
  if (units <= 0) return null;
  const sql = await db();
  const rows = (size
    ? await sql`
        UPDATE products SET size_stock = jsonb_set(size_stock, ARRAY[${size}]::text[], to_jsonb((size_stock->>${size})::int - ${units})), updated_at = now()
        WHERE id = ${productId} AND jsonb_typeof(size_stock->${size}) = 'number'
        RETURNING (size_stock->>${size})::int AS stock`
    : await sql`
        UPDATE products SET stock = stock - ${units}, updated_at = now()
        WHERE id = ${productId} AND stock IS NOT NULL
        RETURNING stock`) as { stock: number }[];
  return rows[0]?.stock ?? null;
}

/** Нөөцөд буцааж нэмнэ (хүргэлт/бэлгийг буцаахад) */
export async function restoreStock(productId: string, units: number, size?: string | null) {
  if (units <= 0) return;
  const sql = await db();
  if (size)
    await sql`
      UPDATE products SET size_stock = jsonb_set(size_stock, ARRAY[${size}]::text[], to_jsonb((size_stock->>${size})::int + ${units})), updated_at = now()
      WHERE id = ${productId} AND jsonb_typeof(size_stock->${size}) = 'number'`;
  else await sql`UPDATE products SET stock = stock + ${units}, updated_at = now() WHERE id = ${productId} AND stock IS NOT NULL`;
}

/** Нөөцөөс эхэлж хуваарилах ширхэг (размер бүрээр): урьдчилсан захиалга + нөөц ирэхэд хүргэх бэлэг */
export const reservedBySize = cache(async (productId: string): Promise<Record<string, number>> => {
  try {
    const sql = await db();
    const rows = (await sql`
      SELECT coalesce(size, '') AS size, (
        coalesce(sum(quantity + free_qty) FILTER (WHERE is_preorder AND shipped_at IS NULL AND delivered_at IS NULL), 0) +
        coalesce(sum(free_later) FILTER (WHERE NOT is_preorder AND free_later > 0 AND gift_sent_at IS NULL), 0)
      )::int AS n
      FROM orders WHERE status = 'paid' AND product_id = ${productId}
      GROUP BY coalesce(size, '')`) as { size: string; n: number }[];
    return Object.fromEntries(rows.map((r) => [r.size, r.n]));
  } catch {
    return {};
  }
});

/** Размергүй бүтээгдэхүүний (эсвэл бүх размерын нийт) хуваарилсан ширхэг */
export async function reservedUnits(productId: string, size?: string | null): Promise<number> {
  const m = await reservedBySize(productId);
  if (size !== undefined) return m[size || ""] ?? 0;
  return Object.values(m).reduce((a, b) => a + b, 0);
}

/** Шинэ захиалгад зарах боломжтой тоо = нөөц − урьдчилсан/бэлэгт хуваарилсан. null = хязгааргүй */
export async function getAvailable(
  p: { id: string; stock: number | null; sizeStock?: Record<string, number | null> },
  size?: string | null
) {
  const stock = size ? (typeof p.sizeStock?.[size] === "number" ? (p.sizeStock[size] as number) : null) : p.stock;
  const reserved = stock === null ? 0 : await reservedUnits(p.id, size ?? null);
  return { stock, reserved, available: stock === null ? null : Math.max(0, stock - reserved) };
}
