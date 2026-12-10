import Link from "next/link";
import type { Metadata } from "next";
import { db, type Order } from "@/lib/db";
import { formatMNT } from "@/lib/config";
import { requireAdmin } from "@/lib/admin-auth";
import { AdminShell, StatusBadge, dt, orderState } from "@/components/admin/ui";
import { FulfillButtons } from "@/components/admin/FulfillButtons";
import { NoAddress } from "@/components/admin/ui";
import { Icon } from "@/components/admin/Icon";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Захиалгууд — Админ", robots: { index: false } };

const FILTERS = [
  { key: "paid", label: "Төлсөн" },
  { key: "deliver", label: "Хүргэх" },
  { key: "shipped", label: "Хүргэлтэнд" },
  { key: "delivered", label: "Хүргэсэн" },
  { key: "pending", label: "Төлбөр хүлээж буй" },
  { key: "all", label: "Бүгд" },
] as const;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ f?: string; q?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const f = FILTERS.some((x) => x.key === sp.f) ? sp.f! : "paid";
  const q = (sp.q || "").trim().slice(0, 40);
  const like = `%${q}%`;
  const idLike = `${q.toLowerCase()}%`;

  const sql = await db();
  const rows = (await sql`
    SELECT * FROM orders
    WHERE (${f} = 'all'
        OR (${f} = 'paid' AND status = 'paid')
        OR (${f} = 'deliver' AND status = 'paid' AND shipped_at IS NULL AND delivered_at IS NULL)
        OR (${f} = 'shipped' AND status = 'paid' AND shipped_at IS NOT NULL AND delivered_at IS NULL)
        OR (${f} = 'delivered' AND status = 'paid' AND delivered_at IS NOT NULL)
        OR (${f} = 'pending' AND status = 'pending'))
      AND (${q} = '' OR phone LIKE ${like} OR coalesce(address, '') ILIKE ${like} OR id LIKE ${idLike})
    ORDER BY created_at DESC
    LIMIT 300`) as Order[];

  const total = rows.filter((r) => r.status === "paid").reduce((a, r) => a + r.amount, 0);
  const back = `/admin/orders?f=${f}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <AdminShell active="orders" title="Захиалгууд">
      <div className="adm-toolbar">
        <div className="adm-tabs">
          {FILTERS.map((x) => (
            <Link key={x.key} href={`/admin/orders?f=${x.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={x.key === f ? "on" : undefined}>
              {x.label}
            </Link>
          ))}
        </div>
        <form className="adm-search">
          <input type="hidden" name="f" value={f} />
          <Icon name="search" size={16} />
          <input name="q" defaultValue={q} placeholder="Утас, хаяг, №" />
        </form>
      </div>

      <p className="adm-muted small" style={{ margin: "0 0 10px" }}>
        {rows.length} захиалга{total > 0 && ` · төлсөн дүн ${formatMNT(total)}`}
      </p>

      {rows.length === 0 ? (
        <div className="adm-panel"><p className="adm-empty">Захиалга олдсонгүй.</p></div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Огноо</th><th>№</th><th>Утас</th><th>Хаяг</th><th>Тоо</th><th>Дүн</th><th>Төлөв</th><th></th></tr>
            </thead>
            <tbody>
              {rows.map((o) => {
                const st = orderState(o);
                return (
                  <tr key={o.id}>
                    <td className="nowrap">{dt(o.created_at)}</td>
                    <td className="mono">{o.id.slice(0, 8).toUpperCase()}</td>
                    <td className="nowrap"><a href={`tel:${o.phone}`} className="adm-strong">{o.phone}</a></td>
                    <td className="addr">{o.address || <NoAddress />}</td>
                    <td className="nowrap">{o.quantity}{o.free_qty > 0 && <span className="adm-free">+{o.free_qty}</span>}</td>
                    <td className="nowrap adm-strong">{formatMNT(o.amount)}</td>
                    <td><StatusBadge state={st} /></td>
                    <td><FulfillButtons id={o.id} state={st} back={back} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
