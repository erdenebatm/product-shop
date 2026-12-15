import Link from "next/link";
import { after } from "next/server";
import type { Metadata } from "next";
import { db, type Order } from "@/lib/db";
import { formatMNT } from "@/lib/config";
import { requireAdmin } from "@/lib/admin-auth";
import { sweepNotifications } from "@/lib/notify";
import { listProducts, productImage, type ProductRow } from "@/lib/product";
import { orderState } from "@/lib/fulfillment";
import { AdminShell, Card, NoAddress, Panel, StatusBadge, dt } from "@/components/admin/ui";
import { FulfillButtons, GiftButton } from "@/components/admin/FulfillButtons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Хянах самбар — Админ", robots: { index: false } };

type Stats = {
  today_rev: number; today_n: number; month_rev: number; total_rev: number; paid_n: number; units: number;
  to_deliver: number; pre: number; shipping: number; delivered: number; no_addr: number; pending_n: number;
};

function MiniList({ rows, empty }: { rows: Order[]; empty: string }) {
  if (!rows.length) return <p className="adm-empty">{empty}</p>;
  return (
    <div className="adm-list">
      {rows.map((o) => (
        <div key={o.id} className="adm-list-row">
          <div className="adm-list-main">
            <div className="adm-list-top">
              <a href={`tel:${o.phone}`} className="adm-strong">{o.phone}</a>
              {o.is_preorder && orderState(o) === "paid" ? <span className="adm-badge pre">⏳ Урьдчилсан</span> : <StatusBadge state={orderState(o)} />}
            </div>
            <div className="adm-muted adm-clip">{o.address || <NoAddress />}</div>
            <div className="adm-muted small">
              {dt(o.paid_at)} · {o.product_name}{o.size ? ` (${o.size})` : ""} · {o.quantity} ш{o.free_qty > 0 ? ` +${o.free_qty} үнэгүй` : ""} · {formatMNT(o.amount)}
              {o.free_later > 0 && !o.gift_sent_at && <span className="adm-badge gift" style={{ marginLeft: 6 }}>🎁 Бэлэг {o.free_later} хүлээгдэж буй</span>}
            </div>
          </div>
          <div className="adm-actions-col">
            <FulfillButtons id={o.id} state={orderState(o)} back="/admin" />
            {o.free_later > 0 && !o.gift_sent_at && <GiftButton id={o.id} sent={false} back="/admin" />}
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function Dashboard() {
  await requireAdmin();
  after(() => sweepNotifications().catch(() => {}));
  const sql = await db();
  const [statsRows, toDeliver, preorders, shipping, productsRaw] = await Promise.all([
    sql`
      WITH b AS (SELECT (date_trunc('day', now() AT TIME ZONE 'Asia/Ulaanbaatar') AT TIME ZONE 'Asia/Ulaanbaatar') AS d,
                        (date_trunc('month', now() AT TIME ZONE 'Asia/Ulaanbaatar') AT TIME ZONE 'Asia/Ulaanbaatar') AS m)
      SELECT
        coalesce(sum(amount) FILTER (WHERE status = 'paid' AND paid_at >= b.d), 0)::int AS today_rev,
        count(*) FILTER (WHERE status = 'paid' AND paid_at >= b.d)::int AS today_n,
        coalesce(sum(amount) FILTER (WHERE status = 'paid' AND paid_at >= b.m), 0)::int AS month_rev,
        coalesce(sum(amount) FILTER (WHERE status = 'paid'), 0)::int AS total_rev,
        count(*) FILTER (WHERE status = 'paid')::int AS paid_n,
        coalesce(sum(quantity + free_qty) FILTER (WHERE status = 'paid'), 0)::int AS units,
        count(*) FILTER (WHERE status = 'paid' AND NOT is_preorder AND shipped_at IS NULL AND delivered_at IS NULL)::int AS to_deliver,
        count(*) FILTER (WHERE status = 'paid' AND (
          (is_preorder AND shipped_at IS NULL AND delivered_at IS NULL)
          OR (NOT is_preorder AND free_later > 0 AND gift_sent_at IS NULL)))::int AS pre,
        count(*) FILTER (WHERE status = 'paid' AND shipped_at IS NOT NULL AND delivered_at IS NULL)::int AS shipping,
        count(*) FILTER (WHERE status = 'paid' AND delivered_at IS NOT NULL)::int AS delivered,
        count(*) FILTER (WHERE status = 'paid' AND address IS NULL AND delivered_at IS NULL)::int AS no_addr,
        count(*) FILTER (WHERE status = 'pending' AND created_at > now() - interval '24 hours')::int AS pending_n
      FROM orders, b`,
    sql`SELECT * FROM orders WHERE status = 'paid' AND NOT is_preorder AND shipped_at IS NULL AND delivered_at IS NULL ORDER BY paid_at LIMIT 8`,
    sql`SELECT * FROM orders WHERE status = 'paid' AND (
          (is_preorder AND shipped_at IS NULL AND delivered_at IS NULL)
          OR (NOT is_preorder AND free_later > 0 AND gift_sent_at IS NULL))
        ORDER BY paid_at LIMIT 8`,
    sql`SELECT * FROM orders WHERE status = 'paid' AND shipped_at IS NOT NULL AND delivered_at IS NULL ORDER BY shipped_at LIMIT 8`,
    listProducts(),
  ]);
  const s = (statsRows as Stats[])[0];
  const products = productsRaw as ProductRow[];

  const stages = [
    { href: "/admin/orders?f=deliver", label: "Хүргэх", n: s.to_deliver, tone: "paid", sub: s.no_addr > 0 ? `${s.no_addr} хаяггүй` : "Шинэ, төлсөн" },
    { href: "/admin/orders?f=pre", label: "Урьдчилсан", n: s.pre, tone: "pre", sub: "Захиалга · бэлэг" },
    { href: "/admin/orders?f=shipped", label: "Хүргэлтэнд", n: s.shipping, tone: "shipped", sub: "Замд яваа" },
    { href: "/admin/orders?f=delivered", label: "Хүргэсэн", n: s.delivered, tone: "delivered", sub: "Дууссан" },
    { href: "/admin/orders?f=pending", label: "Төлбөр хүлээж буй", n: s.pending_n, tone: "pending", sub: "Сүүлийн 24 цаг" },
  ];

  return (
    <AdminShell active="dashboard" title="Хянах самбар">
      <div className="adm-stages">
        {stages.map((x) => (
          <Link key={x.href} href={x.href} className={`adm-stage ${x.tone}${x.tone === "paid" && x.n > 0 ? " hot" : ""}`}>
            <span className="adm-stage-label">{x.label}</span>
            <span className="adm-stage-n">{x.n}</span>
            <span className="adm-stage-sub">{x.sub}</span>
          </Link>
        ))}
      </div>

      <div className="adm-cards three">
        <Card label="Өнөөдрийн орлого" value={formatMNT(s.today_rev)} sub={`${s.today_n} захиалга`} />
        <Card label="Энэ сарын орлого" value={formatMNT(s.month_rev)} />
        <Card label="Нийт орлого" value={formatMNT(s.total_rev)} sub={`${s.paid_n} захиалга · ${s.units} ширхэг`} />
      </div>

      <div className="adm-split">
        <div className="adm-stack">
          <Panel title={`Хүргэх (${s.to_deliver})`} action={<Link href="/admin/orders?f=deliver" className="adm-link">Бүгд →</Link>}>
            <MiniList rows={toDeliver as Order[]} empty="Хүргэх захиалга алга. 🎉" />
          </Panel>
          {s.pre > 0 && (
            <Panel title={`⏳ Урьдчилсан (${s.pre})`} action={<Link href="/admin/orders?f=pre" className="adm-link">Бүгд →</Link>}>
              <p className="adm-muted small" style={{ marginTop: -6 }}>Урьдчилсан захиалга ба нөөц ирэхэд хүргэх бэлэг. Эрт захиалсан нь эхэндээ; хүргэхэд нөөцөөс хасагдана.</p>
              <MiniList rows={preorders as Order[]} empty="" />
            </Panel>
          )}
          <Panel title={`Хүргэлтэнд (${s.shipping})`} action={<Link href="/admin/orders?f=shipped" className="adm-link">Бүгд →</Link>}>
            <MiniList rows={shipping as Order[]} empty="Хүргэлтэнд яваа захиалга алга." />
          </Panel>
        </div>

        <Panel title={`Бүтээгдэхүүн (${products.length})`} action={<Link href="/admin/products" className="adm-link">Бүгд →</Link>}>
          {products.length === 0 ? (
            <p className="adm-empty">Бүтээгдэхүүн алга.</p>
          ) : (
            <div className="adm-plist">
              {products.slice(0, 6).map((p) => (
                <Link key={p.id} href={`/admin/products/${p.id}`} className="adm-prow">
                  <span className="adm-prow-main">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={productImage(p)} alt="" />
                    <span className="adm-prow-info">
                      <span className="adm-strong adm-clip">{p.placement === "home" ? "🏠 " : ""}{p.name}</span>
                      <span className="adm-prow-meta">
                        <b>{formatMNT(p.price)}</b>
                        {!p.active && <span className="adm-badge cancelled">Нуусан</span>}
                        {p.sizes.length > 0 && <span className="adm-badge shipped">{p.sizes.length} размер</span>}
                        {p.sizes.length === 0 && p.stock !== null && (
                          <span className={`adm-badge ${p.stock <= 0 ? "noaddr" : p.stock <= 5 ? "paid" : "shipped"}`}>
                            {p.stock <= 0 ? "Дууссан" : `Үлдэгдэл ${p.stock}`}
                          </span>
                        )}
                      </span>
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </AdminShell>
  );
}
