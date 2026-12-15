import Link from "next/link";
import { formatMNT } from "@/lib/config";
import { mediaView, productImage, type ProductRow, type Shop } from "@/lib/product";
import { effectiveMaxQty, maxPaidForStock, promoActive } from "@/lib/promo";
import { getAvailable } from "@/lib/stock";
import Gallery from "./Gallery";
import NoSave from "./NoSave";
import OrderForm from "./OrderForm";
import SizedOrderForm from "./SizedOrderForm";

/**
 * Бүтээгдэхүүний хуудасны агуулга (нүүр хуудас ба /p/[slug] хоёулаа ашиглана).
 * variant "home": зүүн дээд буланд "Бусад бүтээгдэхүүн"; "product": "‹ Бүх бүтээгдэхүүн".
 */
export default async function ProductView({
  product,
  shop,
  variant,
  otherCount,
}: {
  product: ProductRow;
  shop: Shop;
  variant: "home" | "product";
  otherCount: number;
}) {
  const sized = product.sizes.length > 0;
  const avail = await getAvailable(product);
  const sizeOpts = sized
    ? await Promise.all(product.sizes.map(async (name) => ({ name, available: (await getAvailable(product, name)).available })))
    : [];
  const allSizesOut = sized && sizeOpts.every((s) => s.available !== null && s.available < 1);
  const stock = sized ? null : avail.available;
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
        {variant === "product" ? (
          <Link href={otherCount > 0 ? "/products" : "/"} className="top-back">‹ {otherCount > 0 ? "Бүх бүтээгдэхүүн" : "Нүүр хуудас"}</Link>
        ) : otherCount > 0 ? (
          <Link href="/products" className="top-others" prefetch>Бусад бүтээгдэхүүн <span aria-hidden="true">→</span></Link>
        ) : (
          <span className="logo">{shop.shopName}</span>
        )}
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
          ) : sized ? (
            allSizesOut && !product.preorderEnabled ? (
              <p className="soldout">Уучлаарай, бүх размер дууссан байна. Удахгүй дахин нийлүүлнэ.</p>
            ) : (
              <SizedOrderForm
                productId={product.id}
                price={product.price}
                baseMax={baseMax}
                promo={promo}
                preorderEnabled={product.preorderEnabled}
                preorderNote={product.preorderNote}
                sizes={sizeOpts}
              />
            )
          ) : preorder ? (
            <OrderForm productId={product.id} price={product.price} maxQty={baseMax} promo={promo} preorder={{ note: product.preorderNote }} />
          ) : soldOut ? (
            <p className="soldout">Уучлаарай, бүтээгдэхүүн дууссан байна. Удахгүй дахин нийлүүлнэ.</p>
          ) : (
            <OrderForm productId={product.id} price={product.price} maxQty={maxQty} stockLimited={maxQty < baseMax} available={stock} promo={promo} />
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
