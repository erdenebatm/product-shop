import type { Metadata } from "next";
import { db, type Order } from "@/lib/db";
import { formatMNT } from "@/lib/config";
import { getShop } from "@/lib/product";
import { CUSTOMER_LABEL, STEPS, normPhone, orderState, stepIndex } from "@/lib/fulfillment";
import MyOrders from "./MyOrders";
import NoSave from "../NoSave";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Захиалга шалгах", robots: { index: false } };

const dt = (s: string | null) =>
  s ? new Date(s).toLocaleString("mn-MN", { timeZone: "Asia/Ulaanbaatar", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ phone?: string }> }) {
  const sp = await searchParams;
  const phone = normPhone((sp.phone || "").slice(0, 20));
  const shop = await getShop();
  const valid = /^\+?\d{8,12}$/.test(phone);

  let orders: Order[] = [];
  if (valid) {
    const sql = await db();
    // Төлсөн захиалгууд + сүүлийн 24 цагийн төлөгдөөгүй захиалга. Хувийн мэдээллийг (хаяг) харуулахгүй.
    orders = (await sql`
      SELECT * FROM orders
      WHERE phone = ${phone} AND (status = 'paid' OR (status = 'pending' AND created_at > now() - interval '24 hours'))
      ORDER BY created_at DESC LIMIT 10`) as Order[];
  }

  return (
    <main className="wrap narrow">
      <NoSave />
      <header className="top">
        <a href="/" className="logo" style={{ color: "inherit" }}>{shop.shopName}</a>
        {shop.contactPhone && <a href={`tel:${shop.contactPhone}`}>☎ {shop.contactPhone}</a>}
      </header>

      <section className="card">
        <h1 style={{ fontSize: 26 }}>Захиалга шалгах</h1>
        <p className="muted" style={{ marginTop: 0 }}>Захиалга өгөхдөө оруулсан утасны дугаараа бичнэ үү.</p>
        <form className="track-form" action="/track">
          <input name="phone" defaultValue={sp.phone || ""} required inputMode="tel" autoComplete="tel" placeholder="99112233" aria-label="Утасны дугаар" />
          <button className="btn">Шалгах</button>
        </form>
        {sp.phone && !valid && <p className="error">Утасны дугаар буруу байна</p>}
      </section>

      {valid && (
        <section className="track-list">
          {orders.length === 0 ? (
            <div className="card"><p className="muted" style={{ margin: 0 }}>Энэ дугаараар захиалга олдсонгүй.</p></div>
          ) : (
            orders.map((o) => {
              const st = orderState(o);
              const si = stepIndex(st);
              return (
                <div className="card track-item" key={o.id}>
                  <div className="track-head">
                    <div>
                      <b>№ {o.id.slice(0, 8).toUpperCase()}</b>
                      <div className="muted">{dt(o.created_at)} · {o.product_name} × {o.quantity} · {formatMNT(o.amount)}</div>
                    </div>
                    <span className={`pill ${st}`}>{CUSTOMER_LABEL[st]}</span>
                  </div>
                  {si >= 0 && (
                    <ol className="steps">
                      {STEPS.map((s, k) => (
                        <li key={s.key} className={k <= si ? "done" : undefined}>{s.label}</li>
                      ))}
                    </ol>
                  )}
                  {st === "paid" && !o.address && (
                    <p className="warn-note">Хүргэлтийн хаяг ирээгүй байна. Захиалга өгсөн утсан дээрээ төлбөрийн хуудсаа нээж хаягаа оруулна уу{shop.contactPhone ? `, эсвэл ${shop.contactPhone} дугаарт холбогдоно уу` : ""}.</p>
                  )}
                </div>
              );
            })
          )}
        </section>
      )}

      <MyOrders />
    </main>
  );
}
