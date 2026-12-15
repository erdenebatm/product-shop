import { NextResponse, after } from "next/server";
import { sweepNotifications } from "@/lib/notify";
import { db, type Order } from "@/lib/db";
import { normPhone, orderState } from "@/lib/fulfillment";

export const dynamic = "force-dynamic";

// Худалдан авагчид харуулах мэдээлэл: хаяг, утас зэрэг хувийн мэдээллийг БУЦААХГҮЙ.
// Бүтэн id нь төлбөрийн хуудас руу орох "түлхүүр" тул утсаар хайхад буцаахгүй (зөвхөн богино №).
function view(o: Order, withId: boolean) {
  return {
    id: withId ? o.id : o.id.slice(0, 8),
    no: o.id.slice(0, 8).toUpperCase(),
    createdAt: o.created_at,
    product: o.product_name,
    quantity: o.quantity,
    size: o.size,
    free: o.free_qty || 0,
    amount: o.amount,
    state: orderState(o),
    preorder: !!o.is_preorder,
    giftLater: o.free_later || 0,
    giftSent: !!o.gift_sent_at,
    paidAt: o.paid_at,
    shippedAt: o.shipped_at,
    deliveredAt: o.delivered_at,
    hasAddress: !!o.address,
  };
}

const headers = { "Cache-Control": "no-store" };

/** GET /api/track?phone=99112233 — утасны дугаараар захиалгууд (нэг query) */
export async function GET(req: Request) {
  const phone = normPhone((new URL(req.url).searchParams.get("phone") || "").slice(0, 20));
  after(() => sweepNotifications().catch(() => {}));
  if (!/^\+?\d{8,12}$/.test(phone)) return NextResponse.json({ error: "Утасны дугаар буруу байна" }, { status: 400, headers });
  const sql = await db();
  const rows = (await sql`
    SELECT * FROM orders
    WHERE phone = ${phone} AND (status = 'paid' OR (status = 'pending' AND created_at > now() - interval '24 hours'))
    ORDER BY created_at DESC LIMIT 10`) as Order[];
  return NextResponse.json({ orders: rows.map((o) => view(o, false)) }, { headers });
}

/** POST /api/track { ids: [...] } — энэ төхөөрөмж дээр хийсэн захиалгуудын төлөв (нэг query) */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const ids = (Array.isArray(body.ids) ? body.ids : [])
    .filter((x: unknown): x is string => typeof x === "string" && /^[0-9a-f-]{36}$/.test(x))
    .slice(0, 10);
  if (!ids.length) return NextResponse.json({ orders: [] }, { headers });
  const sql = await db();
  const rows = (await sql`SELECT * FROM orders WHERE id = ANY(${ids}) AND status <> 'cancelled' ORDER BY created_at DESC`) as Order[];
  // Энэ төхөөрөмж id-г аль хэдийн мэдэж байгаа тул буцааж болно
  return NextResponse.json({ orders: rows.map((o) => view(o, true)) }, { headers });
}
