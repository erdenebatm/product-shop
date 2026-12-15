import { cache } from "react";
import { db } from "./db";

/**
 * Бүтээгдэхүүн бүрийн үлдэгдэл: products.stock (null = хязгааргүй / хянахгүй).
 * Бүтээгдэхүүний мэдээлэл (data)-аас ТУСДАА багана тул төлбөрөөр хасагдах ба админ засварлах нь бие биеэ дарж бичихгүй.
 */
export async function setStock(productId: string, n: number | null) {
  const sql = await db();
  await sql`UPDATE products SET stock = ${n}, updated_at = now() WHERE id = ${productId}`;
}

/** Төлбөр төлөгдмөгц / хүргэлтэнд гаргахад хасна (атомаар). Хянахгүй бол null. */
export async function consumeStock(productId: string, units: number): Promise<number | null> {
  if (units <= 0) return null;
  const sql = await db();
  const rows = (await sql`
    UPDATE products SET stock = stock - ${units}, updated_at = now()
    WHERE id = ${productId} AND stock IS NOT NULL
    RETURNING stock`) as { stock: number }[];
  return rows[0]?.stock ?? null;
}

/** Нөөцөд буцааж нэмнэ (хүргэлт/бэлгийг буцаахад) */
export async function restoreStock(productId: string, units: number) {
  if (units <= 0) return;
  const sql = await db();
  await sql`UPDATE products SET stock = stock + ${units}, updated_at = now() WHERE id = ${productId} AND stock IS NOT NULL`;
}

/** Нөөцөөс эхэлж хуваарилах ширхэг: урьдчилсан захиалга + нөөц ирэхэд хүргэх бэлэг */
export const reservedUnits = cache(async (productId: string): Promise<number> => {
  try {
    const sql = await db();
    const rows = (await sql`
      SELECT (
        coalesce(sum(quantity + free_qty) FILTER (WHERE is_preorder AND shipped_at IS NULL AND delivered_at IS NULL), 0) +
        coalesce(sum(free_later) FILTER (WHERE NOT is_preorder AND free_later > 0 AND gift_sent_at IS NULL), 0)
      )::int AS n
      FROM orders WHERE status = 'paid' AND product_id = ${productId}`) as { n: number }[];
    return rows[0]?.n ?? 0;
  } catch {
    return 0;
  }
});

/** Шинэ захиалгад зарах боломжтой тоо = нөөц − урьдчилсан/бэлэгт хуваарилсан. null = хязгааргүй */
export async function getAvailable(p: { id: string; stock: number | null }) {
  const reserved = p.stock === null ? 0 : await reservedUnits(p.id);
  return { stock: p.stock, reserved, available: p.stock === null ? null : Math.max(0, p.stock - reserved) };
}
