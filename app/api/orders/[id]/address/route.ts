import { NextResponse } from "next/server";
import { after } from "next/server";
import { db, getOrder } from "@/lib/db";
import { notifyOrder } from "@/lib/notify";

export const dynamic = "force-dynamic";

// Төлбөр амжилттай болсны дараа хүргэлтийн хаягийг хадгална.
// Хүргэлтэнд гарсны дараа өөрчлөхгүй (холбоосыг олж авсан хүн хаяг солихоос сэргийлнэ).
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const address = typeof body.address === "string" ? body.address.trim().slice(0, 500) : "";
  if (address.length < 5) return NextResponse.json({ error: "Хүргэлтийн хаягаа дэлгэрэнгүй оруулна уу" }, { status: 400 });

  const order = await getOrder(id);
  if (!order) return NextResponse.json({ error: "Захиалга олдсонгүй" }, { status: 404 });
  if (order.status !== "paid") return NextResponse.json({ error: "Төлбөр төлөгдсөний дараа хаяг оруулна" }, { status: 409 });
  if (order.shipped_at || order.delivered_at)
    return NextResponse.json({ error: "Захиалга хүргэлтэнд гарсан тул хаяг өөрчлөх боломжгүй. Бидэнтэй холбогдоно уу." }, { status: 409 });

  const sql = await db();
  const rows = (await sql`
    UPDATE orders SET address = ${address}
    WHERE id = ${id} AND status = 'paid' AND shipped_at IS NULL AND delivered_at IS NULL
      AND address IS DISTINCT FROM ${address}
    RETURNING id`) as { id: string }[];
  const hadAddress = !!order.address;
  if (rows.length) after(() => notifyOrder(id, "address", hadAddress));
  return NextResponse.json({ ok: true });
}
