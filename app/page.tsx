// Нүүр хуудсыг урьдчилан бэлдэж CDN-ээс шууд өгнө. Админд хадгалахад тэр даруй шинэчлэгдэнэ
// (revalidatePath), мөн 10 минут тутам автоматаар шалгана.
export const revalidate = 600;

import { formatMNT } from "@/lib/config";
import { getProduct, getShop, mediaView, productImage } from "@/lib/product";
import Link from "next/link";
import Gallery from "./Gallery";
import NoSave from "./NoSave";
import { effectiveMaxQty, maxPaidForStock, promoActive } from "@/lib/promo";
import { getAvailable } from "@/lib/stock";
import OrderForm from "./OrderForm";

export default async function Home() {
  const [product, shop, avail] = await Promise.all([getProduct(), getShop(), getAvailable()]);
  const stock = avail.available;
  const promo = { buy: product.promoBuy, free: product.promoFree };
  const baseMax = effectiveMaxQty(product.maxQty, promo);
  const maxQty = maxPaidForStock(baseMax, stock, promo);
  const soldOut = stock !== null && maxQty < 1;
  const preorder = soldOut && product.preorderEnabled;
  const media = product.media.length
    ? product.media.map(mediaView)
    : [{ kind: "image" as const, src: productImage(product), thumb: productImage(product) }];

  return (
    <main className="wrap">
      <NoSave />
      <header className="top">
        <span className="logo">{shop.shopName}</span>
        <nav className="top-links">
          <Link href="/track" prefetch>Захиалга шалгах</Link>
          {shop.contactPhone && <a href={`tel:${shop.contactPhone}`}>☎ {shop.contactPhone}</a>}
        </nav>
      </header>

      <div className="grid">
        <section>
          <Gallery items={media} alt={product.name} />
        </section>

        <section className="card" id="order">
          <h1>{product.name}</h1>
          {product.tagline && <p className="tagline">{product.tagline}</p>}
          {promoActive(promo) && (
            <div className="promo">
              <span className="promo-icon" aria-hidden="true">🎁</span>
              <span className="promo-text">
                <b>{promo.buy} авбал {promo.free} нь үнэгүй</b>
                <small>Захиалахад автоматаар тооцогдоно</small>
              </span>
            </div>
          )}
          <div className="price">
            <b>{formatMNT(product.price)}</b>
            {product.oldPrice && product.oldPrice > product.price && <s>{formatMNT(product.oldPrice)}</s>}
          </div>
          {stock !== null && !preorder && (
            <p className={`stock ${soldOut ? (preorder ? "out pre" : "out") : stock <= 10 ? "low" : "ok"}`}>
              {soldOut ? (preorder ? "Нөөц дууссан · Урьдчилан захиалах боломжтой" : "Дууссан") : stock <= 10 ? `🔥 Сүүлийн ${stock} ширхэг` : "✓ Бэлэн байгаа"}
            </p>
          )}
          {product.features.length > 0 && (
            <ul className="features">
              {product.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          )}
          {!product.active ? (
            <p className="soldout">Одоогоор захиалга авахгүй байна. Удахгүй дахин нээгдэнэ.</p>
          ) : preorder ? (
            <OrderForm price={product.price} maxQty={baseMax} promo={promo} preorder={{ note: product.preorderNote }} />
          ) : soldOut ? (
            <p className="soldout">Уучлаарай, бүтээгдэхүүн дууссан байна. Удахгүй дахин нийлүүлнэ.</p>
          ) : (
            <OrderForm price={product.price} maxQty={maxQty} stockLimited={maxQty < baseMax} available={stock} promo={promo} />
          )}
        </section>
      </div>

      {product.description && (
        <section className="card" style={{ marginTop: 24 }}>
          <h2 style={{ marginTop: 0 }}>Дэлгэрэнгүй</h2>
          <p className="desc">{product.description}</p>
        </section>
      )}

      <footer>
        © {new Date().getFullYear()} {shop.shopName}
      </footer>
    </main>
  );
}
