import type { Metadata } from "next";
import Link from "next/link";
import { formatMNT } from "@/lib/config";
import { requireAdmin } from "@/lib/admin-auth";
import { listProducts, productImage } from "@/lib/product";
import { promoActive } from "@/lib/promo";
import { AdminShell } from "@/components/admin/ui";
import { createProduct, moveProduct } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Бүтээгдэхүүн — Админ", robots: { index: false } };

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<{ m?: string; e?: string }> }) {
  await requireAdmin();
  const { m, e } = await searchParams;
  const all = await listProducts();
  const home = all.find((p) => p.placement === "home");
  const others = all.filter((p) => p.placement !== "home");

  const Row = ({ p, i, n }: { p: (typeof all)[number]; i?: number; n?: number }) => (
    <div className="adm-prow">
      <Link href={`/admin/products/${p.id}`} className="adm-prow-main">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={productImage(p)} alt="" />
        <div className="adm-prow-info">
          <div className="adm-strong adm-clip">{p.name}</div>
          <div className="adm-prow-meta">
            <b>{formatMNT(p.price)}</b>
            {!p.active && <span className="adm-badge cancelled">Нуусан</span>}
            {p.sizes.length > 0 && <span className="adm-badge shipped">Размер: {p.sizes.join(" · ")}</span>}
            {p.sizes.length === 0 && p.stock !== null && (
              <span className={`adm-badge ${p.stock <= 0 ? "noaddr" : p.stock <= 5 ? "paid" : "shipped"}`}>
                {p.stock <= 0 ? "Дууссан" : `Үлдэгдэл ${p.stock}`}
              </span>
            )}
            {promoActive({ buy: p.promoBuy, free: p.promoFree }) && <span className="adm-badge gift">🎁 {p.promoBuy}+{p.promoFree}</span>}
          </div>
        </div>
      </Link>
      {i !== undefined && n !== undefined && n > 1 && (
        <div className="adm-prow-move">
          <form action={moveProduct}>
            <input type="hidden" name="id" value={p.id} /><input type="hidden" name="dir" value="up" />
            <button disabled={i === 0} aria-label="Дээш">↑</button>
          </form>
          <form action={moveProduct}>
            <input type="hidden" name="id" value={p.id} /><input type="hidden" name="dir" value="down" />
            <button disabled={i === n - 1} aria-label="Доош">↓</button>
          </form>
        </div>
      )}
    </div>
  );

  return (
    <AdminShell
      active="product"
      title="Бүтээгдэхүүн"
      flash={m === "deleted" ? "Устгалаа" : null}
      error={e || null}
      actions={
        <form action={createProduct}>
          <button className="adm-btn">+ Шинэ</button>
        </form>
      }
    >
      <section className="adm-panel" style={{ marginBottom: 16 }}>
        <div className="adm-panel-head"><h2>🏠 Нүүр хуудас</h2></div>
        {home ? <Row p={home} /> : <p className="adm-empty">Нүүр хуудсанд бүтээгдэхүүн сонгоогүй байна.</p>}
      </section>
      <section className="adm-panel">
        <div className="adm-panel-head"><h2>Бусад бүтээгдэхүүн ({others.length})</h2></div>
        {others.length === 0 ? (
          <p className="adm-empty">Одоогоор алга. &quot;+ Шинэ&quot; дарж нэмнэ үү.</p>
        ) : (
          <div className="adm-plist">{others.map((p, i) => <Row key={p.id} p={p} i={i} n={others.length} />)}</div>
        )}
        <p className="adm-muted small" style={{ marginBottom: 0 }}>Сайтын &quot;Бусад бүтээгдэхүүн&quot; хуудсанд энэ дарааллаар харагдана. ↑ ↓ товчоор солино.</p>
      </section>
    </AdminShell>
  );
}
