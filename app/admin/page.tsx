import Link from "next/link";
import { after } from "next/server";
import { sweepNotifications } from "@/lib/notify";
import type { Metadata } from "next";
import { db, type Order } from "@/lib/db";
import { formatMNT } from "@/lib/config";
import { requireAdmin } from "@/lib/admin-auth";
import { getProduct, productImage } from "@/lib/product";
import { AdminShell, Card, Panel, StatusBadge, dt, orderState } from "@/components/admin/ui";
import { FulfillButtons } from "@/components/admin/FulfillButtons";
import { NoAddress } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Хянах самбар — Админ", robots: { index: false } };

type Stats = {
  today_rev: number; today_n: number; month_rev: number; total_rev: number;
  paid_n: number; to_deliver: number; shipping: number; no_addr: number; pending_n: number; units: number;
};

export default async function Dashboard() {
  await requireAdmin();
  after(() => sweepNotifications().catch(() => {}));
  const sql = await db();
  const [statsRows, recent, product] = await Promise.all([
    sql`
      WITH b AS (SELECT (date_trunc('day', now() AT TIME ZONE 'Asia/Ulaanbaatar') AT TIME ZONE 'Asia/Ulaanbaatar') AS d,
                        (date_trunc('month', now() AT TIME ZONE 'Asia/Ulaanbaatar') AT TIME ZONE 'Asia/Ulaanbaatar') AS m)
      SELECT
        coalesce(sum(amount) FILTER (WHERE status = 'paid' AND paid_at >= b.d), 0)::int AS today_rev,
        count(*) FILTER (WHERE status = 'paid' AND paid_at >= b.d)::int AS today_n,
        coalesce(sum(amount) FILTER (WHERE status = 'paid' AND paid_at >= b.m), 0)::int AS month_rev,
        coalesce(sum(amount) FILTER (WHERE status = 'paid'), 0)::int AS total_rev,
        count(*) FILTER (WHERE status = 'paid')::int AS paid_n,
        count(*) FILTER (WHERE status = 'paid' AND shipped_at IS NULL AND delivered_at IS NULL)::int AS to_deliver,
        count(*) FILTER (WHERE status = 'paid' AND shipped_at IS NOT NULL AND delivered_at IS NULL)::int AS shipping,
        count(*) FILTER (WHERE status = 'paid' AND address IS NULL AND delivered_at IS NULL)::int AS no_addr,
        count(*) FILTER (WHERE status = 'pending' AND created_at > now() - interval '24 hours')::int AS pending_n,
        coalesce(sum(quantity + free_qty) FILTER (WHERE status = 'paid'), 0)::int AS units
      FROM orders, b`,
    sql`SELECT * FROM orders WHERE status = 'paid' ORDER BY (delivered_at IS NULL) DESC, (shipped_at IS NULL) DESC, paid_at DESC LIMIT 8`,
    getProduct(),
  ]);
  const s = (statsRows as Stats[])[0];
  const orders = recent as Order[];

  return (
    <AdminShell active="dashboard" title="Хянах самбар">
      <div className="adm-cards">
        <Card label="Өнөөдрийн орлого" value={formatMNT(s.today_rev)} sub={`${s.today_n} захиалга`} />
        <Card label="Энэ сарын орлого" value={formatMNT(s.month_rev)} />
        <Card label="Нийт орлого" value={formatMNT(s.total_rev)} sub={`${s.paid_n} захиалга · ${s.units} ширхэг`} />
        <Card label="Хүргэх хүлээгдэж буй" value={s.to_deliver} tone={s.to_deliver > 0 ? "warn" : undefined}
          sub={<>{s.shipping > 0 && `${s.shipping} хүргэлтэнд · `}{s.no_addr > 0 && `${s.no_addr} хаяггүй · `}<Link href="/admin/orders?f=deliver">Харах →</Link></>} />
      </div>

      <div className="adm-split">
        <Panel title="Сүүлийн төлсөн захиалгууд" action={<Link href="/admin/orders" className="adm-link">Бүгд →</Link>}>
          {orders.length === 0 ? (
            <p className="adm-empty">Одоогоор төлсөн захиалга алга.</p>
          ) : (
            <div className="adm-list">
              {orders.map((o) => (
                <div key={o.id} className="adm-list-row">
                  <div className="adm-list-main">
                    <div className="adm-list-top">
                      <a href={`tel:${o.phone}`} className="adm-strong">{o.phone}</a>
                      <StatusBadge state={orderState(o)} />
                    </div>
                    <div className="adm-muted adm-clip">{o.address || <NoAddress />}</div>
                    <div className="adm-muted small">{dt(o.paid_at)} · {o.quantity} ш{o.free_qty > 0 ? ` +${o.free_qty} үнэгүй` : ""} · {formatMNT(o.amount)}</div>
                  </div>
                  <FulfillButtons id={o.id} state={orderState(o)} back="/admin" />
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Бүтээгдэхүүн" action={<Link href="/admin/product" className="adm-link">Засах →</Link>}>
          <div className="adm-prod">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={productImage(product)} alt="" />
            <div>
              <div className="adm-strong">{product.name}</div>
              <div className="adm-prod-price">{formatMNT(product.price)}</div>
              <span className={`adm-badge ${product.active ? "delivered" : "cancelled"}`}>
                {product.active ? "Худалдаанд" : "Зогсоосон"}
              </span>
            </div>
          </div>
          {s.pending_n > 0 && (
            <p className="adm-muted small" style={{ marginTop: 12 }}>
              Сүүлийн 24 цагт {s.pending_n} хүн захиалга эхлүүлээд төлбөрөө хийгээгүй байна.
            </p>
          )}
        </Panel>
      </div>
    </AdminShell>
  );
}
