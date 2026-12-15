import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { formatMNT } from "@/lib/config";
import { getShop, listProducts, productImage } from "@/lib/product";
import { promoActive } from "@/lib/promo";
import NoSave from "../NoSave";

export const revalidate = 600;
export const metadata: Metadata = { title: "Бусад бүтээгдэхүүн" };

export default async function ProductsPage() {
  const [all, shop] = await Promise.all([listProducts(), getShop()]);
  const home = all.find((p) => p.placement === "home");
  // "Бусад" ангиллынх; нүүр хуудасных нь хамгийн сүүлд "Онцлох" гэж харагдана
  const list = [...all.filter((p) => p.placement === "other" && p.active), ...(home?.active ? [home] : [])];

  return (
    <main className="wrap">
      <NoSave />
      <header className="top">
        <Link href="/" className="top-back">‹ Нүүр хуудас</Link>
        <nav className="top-links">
          <Link href="/track">Захиалга шалгах</Link>
        </nav>
      </header>
      <h1 className="plist-title">Бусад бүтээгдэхүүн</h1>
      {list.length === 0 ? (
        <p className="muted">Одоогоор өөр бүтээгдэхүүн алга.</p>
      ) : (
        <div className="plist">
          {list.map((p) => {
            const img = productImage(p);
            const out = p.sizes.length
              ? p.sizes.every((s) => typeof p.sizeStock[s] === "number" && (p.sizeStock[s] as number) <= 0)
              : p.stock !== null && p.stock <= 0;
            return (
              <Link key={p.id} href={p.placement === "home" ? "/" : `/p/${p.slug}`} className="pcard">
                <div className="pcard-img">
                  <Image src={img} alt={p.name} fill sizes="(min-width: 860px) 300px, 50vw" unoptimized={!img.startsWith("/api/images/")} />
                  {p.placement === "home" && <span className="pcard-tag hot">Онцлох</span>}
                  {promoActive({ buy: p.promoBuy, free: p.promoFree }) && (
                    <span className="pcard-tag promo">🎁 {p.promoBuy}+{p.promoFree}</span>
                  )}
                  {out && <span className="pcard-tag out">{p.preorderEnabled ? "Урьдчилан захиалах" : "Дууссан"}</span>}
                </div>
                <div className="pcard-body">
                  <div className="pcard-name">{p.name}</div>
                  {p.tagline && <div className="pcard-tag-line">{p.tagline}</div>}
                  {p.sizes.length > 0 && <div className="pcard-sizes">{p.sizes.slice(0, 6).join(" · ")}{p.sizes.length > 6 ? " …" : ""}</div>}
                  <div className="pcard-price">
                    <b>{formatMNT(p.price)}</b>
                    {p.oldPrice && p.oldPrice > p.price && <s>{formatMNT(p.oldPrice)}</s>}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
      <footer>© {new Date().getFullYear()} {shop.shopName}</footer>
    </main>
  );
}
