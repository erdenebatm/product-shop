import { NextResponse } from "next/server";
import { getOrder, markPaid } from "@/lib/db";
import { getProvider, callbackToken } from "@/lib/payments";

export const dynamic = "force-dynamic";

// Төлбөрийн провайдер төлөлт хийгдэхэд энийг дуудна.
// Callback-ийн агуулгад итгэхгүй — провайдерээс төлөвийг дахин шалгаж баталгаажуулна.
async function handle(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("order") || "";
  const t = url.searchParams.get("t") || "";
  if (!id || t !== callbackToken(id)) return NextResponse.json({ ok: false }, { status: 403 });

  const order = await getOrder(id);
  if (!order) return NextResponse.json({ ok: false }, { status: 404 });
  if (order.status === "paid") return NextResponse.json({ ok: true });

  if (order.invoice_id && (await getProvider(order.provider).isPaid(order.invoice_id, order.amount))) {
    await markPaid(order.id);
  }
  return NextResponse.json({ ok: true });
}

export const GET = handle;
export const POST = handle;
