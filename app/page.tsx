export const dynamic = "force-dynamic";

import { formatMNT } from "@/lib/config";
import { getProduct, getShop, productImage } from "@/lib/product";
import OrderForm from "./OrderForm";

export default async function Home() {
  const [product, shop] = await Promise.all([getProduct(), getShop()]);

  return (
    <main className="wrap">
      <header className="top">
        <span className="logo">{shop.shopName}</span>
        {shop.contactPhone && <a href={`tel:${shop.contactPhone}`}>☎ {shop.contactPhone}</a>}
      </header>

      <div className="grid">
        <section>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="hero-img" src={productImage(product)} alt={product.name} />
        </section>

        <section className="card" id="order">
          <h1>{product.name}</h1>
          {product.tagline && <p className="tagline">{product.tagline}</p>}
          <div className="price">
            <b>{formatMNT(product.price)}</b>
            {product.oldPrice && product.oldPrice > product.price && <s>{formatMNT(product.oldPrice)}</s>}
          </div>
          {product.features.length > 0 && (
            <ul className="features">
              {product.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          )}
          {product.active ? (
            <OrderForm price={product.price} maxQty={product.maxQty} />
          ) : (
            <p className="soldout">Одоогоор захиалга авахгүй байна. Удахгүй дахин нээгдэнэ.</p>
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
