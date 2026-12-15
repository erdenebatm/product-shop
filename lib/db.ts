import { neon } from "@neondatabase/serverless";

// Vercel дээр Neon integration холбоход DATABASE_URL автоматаар нэмэгдэнэ.
function getSql() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error("DATABASE_URL тохируулаагүй байна (Vercel → Storage → Neon холбоно уу)");
  return neon(url);
}

export type Order = {
  id: string;
  created_at: string;
  customer_name: string | null;
  phone: string;
  email: string | null;
  address: string | null;
  note: string | null;
  quantity: number;
  /** Урамшууллаар үнэгүй өгөх ширхэг */
  free_qty: number;
  /** Нөөц дууссан үед урьдчилан захиалсан (нөөц ирэхэд хүргэнэ) */
  is_preorder: boolean;
  /** Нөөц хүрэлцээгүй тул дараа (нөөц ирэхэд) хүргэх бэлгийн ширхэг */
  free_later: number;
  gift_sent_at: string | null;
  product_id: string | null;
  /** Сонгосон размер (размергүй бүтээгдэхүүнд null) */
  size: string | null;
  unit_price: number;
  amount: number;
  status: "pending" | "paid" | "cancelled";
  provider: string;
  invoice_id: string | null;
  payment_data: PaymentData | null;
  paid_at: string | null;
  shipped_at: string | null;
  notified_at: string | null;
  delivered_at: string | null;
  product_name: string | null;
};

export type PaymentData = {
  qrText?: string;
  qrImage?: string; // base64 PNG эсвэл data URL
  payUrl?: string;
  deeplinks?: { name: string; logo?: string; link: string }[];
};

let schemaReady: Promise<void> | null = null;

/** Бүтээгдэхүүний богино id (URL-д /p/<id>) */
export function newProductId() {
  return globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 8);
}

// Хүснэгтийн бүтэц өөрчлөгдөх бүрт нэмэгдүүлнэ. Таарч байвал DDL-ийг алгасна (1 query).
const SCHEMA_VERSION = 10;

// Компьютергүй ажиллах тул migration-г код өөрөө анх удаа ажиллахдаа хийнэ.
export function ensureSchema() {
  if (!schemaReady) {
    const sql = getSql();
    schemaReady = (async () => {
      try {
        const r = (await sql`SELECT value FROM settings WHERE key = 'schema_version'`) as { value: number }[];
        if (Number(r[0]?.value) >= SCHEMA_VERSION) return;
      } catch {
        // settings хүснэгт хараахан байхгүй — доор үүснэ
      }
      await sql`
        CREATE TABLE IF NOT EXISTS orders (
          id TEXT PRIMARY KEY,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          customer_name TEXT,
          phone TEXT NOT NULL,
          email TEXT,
          address TEXT,
          note TEXT,
          quantity INTEGER NOT NULL,
          unit_price INTEGER NOT NULL,
          amount INTEGER NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          provider TEXT NOT NULL,
          invoice_id TEXT,
          payment_data JSONB,
          paid_at TIMESTAMPTZ
        )`;
      await sql`ALTER TABLE orders ALTER COLUMN customer_name DROP NOT NULL`;
      await sql`CREATE INDEX IF NOT EXISTS orders_created_idx ON orders (created_at DESC)`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS product_name TEXT`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipped_at TIMESTAMPTZ`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS notified_at TIMESTAMPTZ`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS free_qty INTEGER NOT NULL DEFAULT 0`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS is_preorder BOOLEAN NOT NULL DEFAULT false`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS free_later INTEGER NOT NULL DEFAULT 0`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS gift_sent_at TIMESTAMPTZ`;
      // Өмнө нь имэйл явсан (хуучин) төлсөн захиалгуудад дахин имэйл явуулахгүй
      await sql`UPDATE orders SET notified_at = coalesce(paid_at, now()) WHERE status = 'paid' AND notified_at IS NULL AND paid_at < now() - interval '15 minutes'`;
      await sql`CREATE INDEX IF NOT EXISTS orders_phone_idx ON orders (phone, created_at DESC)`;
      await sql`
        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS images (
          id TEXT PRIMARY KEY,
          mime TEXT NOT NULL,
          data TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
      // v9: олон бүтээгдэхүүн
      await sql`
        CREATE TABLE IF NOT EXISTS products (
          id TEXT PRIMARY KEY,
          slug TEXT NOT NULL UNIQUE,
          placement TEXT NOT NULL DEFAULT 'other',
          sort INTEGER NOT NULL DEFAULT 0,
          stock INTEGER,
          deleted BOOLEAN NOT NULL DEFAULT false,
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS product_id TEXT`;
      // v10: размер
      await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS size_stock JSONB NOT NULL DEFAULT '{}'::jsonb`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS size TEXT`;
      await sql`CREATE INDEX IF NOT EXISTS orders_product_idx ON orders (product_id)`;
      // Өмнөх ганц бүтээгдэхүүнийг (settings.product + settings.stock) нүүр хуудасны бүтээгдэхүүн болгон шилжүүлнэ
      const cnt = (await sql`SELECT count(*)::int AS n FROM products`) as { n: number }[];
      if (!cnt[0]?.n) {
        const old = (await sql`SELECT key, value FROM settings WHERE key IN ('product', 'stock')`) as { key: string; value: unknown }[];
        const data = old.find((r) => r.key === "product")?.value ?? {};
        const st = old.find((r) => r.key === "stock")?.value;
        const pid = newProductId();
        await sql`
          INSERT INTO products (id, slug, placement, sort, stock, data)
          VALUES (${pid}, ${pid}, 'home', 0, ${typeof st === "number" ? st : null}, ${JSON.stringify(data)}::jsonb)`;
        await sql`UPDATE orders SET product_id = ${pid} WHERE product_id IS NULL`;
      }
      await sql`
        INSERT INTO settings (key, value) VALUES ('schema_version', ${JSON.stringify(SCHEMA_VERSION)}::jsonb)
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`;
    })().catch((e) => {
      schemaReady = null;
      throw e;
    });
  }
  return schemaReady;
}

export async function db() {
  await ensureSchema();
  return getSql();
}

export async function getOrder(id: string): Promise<Order | null> {
  const sql = await db();
  const rows = (await sql`SELECT * FROM orders WHERE id = ${id}`) as Order[];
  return rows[0] ?? null;
}

/**
 * Захиалгыг төлсөн болгоно. Имэйлийг энд ИЛГЭЭХГҮЙ: худалдан авагч хаягаа оруулмагц
 * бүх мэдээлэлтэй нэг имэйл очно (хаяг 15 минут ирэхгүй бол notify sweep илгээнэ).
 */
export async function markPaid(id: string): Promise<boolean> {
  const sql = await db();
  const rows = (await sql`
    UPDATE orders SET status = 'paid', paid_at = now() WHERE id = ${id} AND status = 'pending'
    RETURNING quantity, free_qty, is_preorder, free_later, product_id, size`) as { quantity: number; free_qty: number; is_preorder: boolean; free_later: number; product_id: string | null; size: string | null }[];
  if (!rows.length) return false;
  // Урьдчилсан захиалга нөөцөөс одоо хасагдахгүй — хүргэлтэнд гаргах үед хасагдана
  if (rows[0].is_preorder) return true;
  // Үлдэгдлээс хасаад нүүр хуудсыг шинэчилнэ ("Сүүлийн N ширхэг", "Дууссан")
  try {
    const { consumeStock } = await import("./stock");
    // Дараа хүргэх бэлгийг одоо хасахгүй (нөөц ирж "Бэлэг хүргэсэн" болгоход хасна)
    const r = rows[0];
    const left = r.product_id ? await consumeStock(r.product_id, r.quantity + (r.free_qty || 0) - (r.free_later || 0), r.size) : null;
    if (left !== null) {
      const { revalidatePath } = await import("next/cache");
      revalidatePath("/", "layout");
    }
  } catch (e) {
    console.error("Үлдэгдэл хасахад алдаа:", e);
  }
  return true;
}
