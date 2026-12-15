import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { getOrder } from "@/lib/db";
import { formatMNT } from "@/lib/config";
import { getShop } from "@/lib/product";
import PaymentStatus from "./PaymentStatus";
import NoSave from "@/app/NoSave";
import { customerLabel, orderState } from "@/lib/fulfillment";

export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();
  const shop = await getShop();

  const pd = order.payment_data || {};
  let qrSrc: string | null = null;
  if (pd.qrImage) qrSrc = pd.qrImage.startsWith("data:") ? pd.qrImage : `data:image/png;base64,${pd.qrImage}`;
  else if (pd.qrText) qrSrc = await QRCode.toDataURL(pd.qrText, { margin: 1, width: 520 });

  return (
    <main className="wrap">
      <NoSave />
      <header className="top">
        <a href="/" className="logo" style={{ color: "inherit" }}>{shop.shopName}</a>
      </header>
      <section className="card pay">
        <PaymentStatus
          id={order.id}
          initialStatus={order.status}
          mock={order.provider === "mock"}
          qrSrc={qrSrc}
          payUrl={pd.payUrl || null}
          deeplinks={pd.deeplinks || []}
          hasAddress={!!order.address}
          stateLabel={customerLabel(orderState(order), order.is_preorder)}
          preorder={order.is_preorder}
        >
          <div className="summary">
            {order.is_preorder && (
              <div><span className="muted">Төрөл</span><span className="pre-tag">⏳ Урьдчилсан захиалга</span></div>
            )}
            <div><span className="muted">Бүтээгдэхүүн</span><span>{order.product_name || "Бүтээгдэхүүн"} × {order.quantity}</span></div>
            {order.size && <div><span className="muted">Размер</span><b>{order.size}</b></div>}
            {order.free_qty > 0 && <div><span className="muted">Урамшуулал</span><span className="free-chip">🎁 +{order.free_qty} үнэгүй</span></div>}
            {order.free_later > 0 && (
              <div>
                <span className="muted">Бэлэг</span>
                <span style={{ textAlign: "right", color: order.gift_sent_at ? "#067647" : "#c2410c", fontWeight: 700 }}>
                  {order.gift_sent_at ? `✓ ${order.free_later} ширхэг хүргэгдсэн` : `${order.free_later} ширхэгийг нөөц ирэхэд хүргэнэ`}
                </span>
              </div>
            )}
            {order.free_qty > 0 && <div><span className="muted">Нийт авах</span><b>{order.quantity + order.free_qty} ширхэг</b></div>}
            <div><span className="muted">Утас</span><span>{order.phone}</span></div>
            {order.address && <div><span className="muted">Хаяг</span><span style={{ textAlign: "right" }}>{order.address}</span></div>}
            <div><span className="muted">Захиалгын №</span><span>{order.id.slice(0, 8).toUpperCase()}</span></div>
            <div><span className="muted">Нийт дүн</span><b>{formatMNT(order.amount)}</b></div>
          </div>
        </PaymentStatus>
      </section>
    </main>
  );
}
