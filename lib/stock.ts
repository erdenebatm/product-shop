import { cache } from "react";
import { db } from "./db";

/**
 * Бүтээгдэхүүний үлдэгдэл. settings.key = 'stock', утга нь тоо эсвэл null (= хязгааргүй / хянахгүй).
 * Бүтээгдэхүүний тохиргооноос ТУСДАА хадгална: төлбөрөөр хасагдах ба админ засварлах нь бие биеэ дарж бичихгүй.
 */
export const getStock = cache(async (): Promise<number | null> => {
  try {
    const sql = await db();
    const rows = (await sql`SELECT value FROM settings WHERE key = 'stock'`) as { value: unknown }[];
    const v = rows[0]?.value;
    return typeof v === "number" ? v : null;
  } catch {
    return null;
  }
});

export async function setStock(n: number | null) {
  const sql = await db();
  await sql`
    INSERT INTO settings (key, value, updated_at) VALUES ('stock', ${JSON.stringify(n)}::jsonb, now())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`;
}

/** Төлбөр төлөгдмөгц хасна (атомаар). Хянахгүй (null) бол юу ч хийхгүй. Шинэ үлдэгдлийг буцаана. */
export async function consumeStock(units: number): Promise<number | null> {
  if (units <= 0) return null;
  const sql = await db();
  const rows = (await sql`
    UPDATE settings SET value = to_jsonb((value #>> '{}')::int - ${units}), updated_at = now()
    WHERE key = 'stock' AND jsonb_typeof(value) = 'number'
    RETURNING value`) as { value: number }[];
  return rows[0]?.value ?? null;
}

/** Нөөцөөс буцааж нэмнэ (урьдчилсан захиалгын хүргэлтийг буцаахад) */
export async function restoreStock(units: number) {
  if (units <= 0) return;
  const sql = await db();
  await sql`
    UPDATE settings SET value = to_jsonb((value #>> '{}')::int + ${units}), updated_at = now()
    WHERE key = 'stock' AND jsonb_typeof(value) = 'number'`;
}

/** Нөөцөөс эхэлж хуваарилах ширхэг: урьдчилсан захиалга + нөөц ирэхэд хүргэх бэлэг */
export const reservedUnits = cache(async (): Promise<number> => {
  try {
    const sql = await db();
    // Урьдчилсан захиалга (бүтэн) + дараа хүргэх бэлэг
    const rows = (await sql`
      SELECT (
        coalesce(sum(quantity + free_qty) FILTER (WHERE is_preorder AND shipped_at IS NULL AND delivered_at IS NULL), 0) +
        coalesce(sum(free_later) FILTER (WHERE NOT is_preorder AND free_later > 0 AND gift_sent_at IS NULL), 0)
      )::int AS n
      FROM orders WHERE status = 'paid'`) as { n: number }[];
    return rows[0]?.n ?? 0;
  } catch {
    return 0;
  }
});

/** Шинэ захиалгад зарах боломжтой тоо = нөөц − урьдчилсан захиалгад хуваарилсан. null = хязгааргүй */
export const getAvailable = cache(async (): Promise<{ stock: number | null; reserved: number; available: number | null }> => {
  const [stock, reserved] = await Promise.all([getStock(), reservedUnits()]);
  return { stock, reserved, available: stock === null ? null : Math.max(0, stock - reserved) };
});
