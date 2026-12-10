import { db } from "./db";

export async function getSetting<T>(key: string): Promise<T | null> {
  const sql = await db();
  const rows = (await sql`SELECT value FROM settings WHERE key = ${key}`) as { value: T }[];
  return rows[0]?.value ?? null;
}

export async function setSetting(key: string, value: unknown) {
  const sql = await db();
  await sql`
    INSERT INTO settings (key, value, updated_at) VALUES (${key}, ${JSON.stringify(value)}::jsonb, now())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`;
}
