import Link from "next/link";
import type { Metadata } from "next";
import { db, type Order } from "@/lib/db";
import { formatMNT } from "@/lib/config";
import { requireAdmin } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/ui";
import { OrderList } from "@/components/admin/OrderList";
import { Icon } from "@/components/admin/Icon";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Захиалгууд — Админ", robots: { index: false } };

// Ангилал бүр тусдаа: төлсөн захиалгууд хүргэлтийн алхмаараа, төлөгдөөгүй нь тусдаа
const FILTERS = [
  { key: "deliver", label: "Хүргэх", tone: "paid" },
  { key: "pre", label: "Урьдчилсан", tone: "pre" },
  { key: "shipped", label: "Хүргэлтэнд", tone: "shipped" },
  { key: "delivered", label: "Хүргэсэн", tone: "delivered" },
  { key: "pending", label: "Төлбөр хүлээж буй", tone: "pending" },
  { key: "all", label: "Бүгд", tone: "all" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

const EMPTY: Record<FilterKey, string> = {
  deliver: "Хүргэх захиалга алга. 🎉",
  pre: "Урьдчилсан захиалга, хүлээгдэж буй бэлэг алга.",
  shipped: "Хүргэлтэнд яваа захиалга алга.",
  delivered: "Хүргэсэн захиалга алга.",
  pending: "Төлбөр хүлээж буй захиалга алга.",
  all: "Захиалга алга.",
};

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ f?: string; q?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  // Хуучин холбоос (?f=paid) → Хүргэх
  const f: FilterKey = FILTERS.some((x) => x.key === sp.f) ? (sp.f as FilterKey) : "deliver";
  const q = (sp.q || "").trim().slice(0, 40);
  const like = `%${q}%`;
  const idLike = `${q.toLowerCase()}%`;

  const sql = await db();
  const [rows, countRows] = await Promise.all([
    sql`
      SELECT * FROM orders
      WHERE (${f} = 'all'
          OR (${f} = 'deliver' AND status = 'paid' AND NOT is_preorder AND shipped_at IS NULL AND delivered_at IS NULL)
          OR (${f} = 'pre' AND status = 'paid' AND (
                (is_preorder AND shipped_at IS NULL AND delivered_at IS NULL)
             OR (NOT is_preorder AND free_later > 0 AND gift_sent_at IS NULL)))
          OR (${f} = 'shipped' AND status = 'paid' AND shipped_at IS NOT NULL AND delivered_at IS NULL)
          OR (${f} = 'delivered' AND status = 'paid' AND delivered_at IS NOT NULL)
          OR (${f} = 'pending' AND status = 'pending'))
        AND (${q} = '' OR phone LIKE ${like} OR coalesce(address, '') ILIKE ${like} OR coalesce(product_name, '') ILIKE ${like} OR id LIKE ${idLike})
      ORDER BY CASE WHEN ${f} = 'pre' THEN extract(epoch FROM paid_at) ELSE -extract(epoch FROM coalesce(paid_at, created_at)) END
      LIMIT 300`,
    sql`
      SELECT
        count(*) FILTER (WHERE status = 'paid' AND NOT is_preorder AND shipped_at IS NULL AND delivered_at IS NULL)::int AS deliver,
        count(*) FILTER (WHERE status = 'paid' AND (
          (is_preorder AND shipped_at IS NULL AND delivered_at IS NULL)
          OR (NOT is_preorder AND free_later > 0 AND gift_sent_at IS NULL)))::int AS pre,
        count(*) FILTER (WHERE status = 'paid' AND shipped_at IS NOT NULL AND delivered_at IS NULL)::int AS shipped,
        count(*) FILTER (WHERE status = 'paid' AND delivered_at IS NOT NULL)::int AS delivered,
        count(*) FILTER (WHERE status = 'pending')::int AS pending,
        count(*)::int AS "all"
      FROM orders
      WHERE (${q} = '' OR phone LIKE ${like} OR coalesce(address, '') ILIKE ${like} OR coalesce(product_name, '') ILIKE ${like} OR id LIKE ${idLike})`,
  ]);
  const list = rows as Order[];
  const counts = (countRows as Record<FilterKey, number>[])[0];
  const total = list.filter((r) => r.status === "paid").reduce((a, r) => a + r.amount, 0);
  const qs = (k: string) => `/admin/orders?f=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
  const back = qs(f);

  return (
    <AdminShell active="orders" title="Захиалгууд">
      <nav className="adm-seg" aria-label="Захиалгын ангилал">
        {FILTERS.map((x) => (
          <Link key={x.key} href={qs(x.key)} className={`${x.tone}${x.key === f ? " on" : ""}`} aria-current={x.key === f ? "page" : undefined}>
            <span className="adm-seg-label">{x.label}</span>
            <span className="adm-seg-count">{counts[x.key]}</span>
          </Link>
        ))}
      </nav>

      <form className="adm-search wide">
        <input type="hidden" name="f" value={f} />
        <Icon name="search" size={16} />
        <input name="q" defaultValue={q} placeholder="Утас, хаяг, бүтээгдэхүүн, №" inputMode="search" />
        {q && <Link href={`/admin/orders?f=${f}`} className="adm-search-x" aria-label="Цэвэрлэх">✕</Link>}
      </form>

      <p className="adm-muted small" style={{ margin: "0 0 10px" }}>
        {list.length} захиалга{total > 0 && ` · ${formatMNT(total)}`}
      </p>

      {list.length === 0 ? (
        <div className="adm-panel"><p className="adm-empty">{q ? "Хайлтад тохирох захиалга олдсонгүй." : EMPTY[f]}</p></div>
      ) : (
        <OrderList rows={list} back={back} showActions={f !== "pending"} />
      )}
    </AdminShell>
  );
}
