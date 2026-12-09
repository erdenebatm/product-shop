import { NextResponse } from "next/server";
import { getOrder, markPaid } from "@/lib/db";

export const dynamic = "force-dynamic";

// Зөвхөн туршилтын (mock) захиалгад ажиллана.
export async function POST(req: Request) {
  const { id } = await req.json().catch(() => ({ id: "" }));
  const order = await getOrder(String(id || ""));
  if (!order || order.provider !== "mock") return NextResponse.json({ error: "Боломжгүй" }, { status: 403 });
  await markPaid(order.id);
  return NextResponse.json({ ok: true });
}
