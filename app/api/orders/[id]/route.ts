import { NextResponse, after } from "next/server";
import { sweepNotifications } from "@/lib/notify";
import { getOrder, markPaid } from "@/lib/db";
import { getProvider } from "@/lib/payments";
import { orderState } from "@/lib/fulfillment";

export const dynamic = "force-dynamic";

// Захиалгын хуудас 4 секунд тутам энийг дуудаж төлөв шалгана.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });

  let status = order.status;
  if (status === "pending" && order.invoice_id && order.provider !== "mock") {
    try {
      if (await getProvider(order.provider).isPaid(order.invoice_id, order.amount)) {
        await markPaid(order.id);
        status = "paid";
      }
    } catch (e) {
      console.error("Төлөв шалгахад алдаа:", e);
    }
  }
  after(() => sweepNotifications().catch((e) => console.error("notify sweep:", e)));
  return NextResponse.json({
    status,
    state: orderState({ ...order, status }),
    hasAddress: !!order.address,
  });
}
