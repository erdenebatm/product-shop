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
