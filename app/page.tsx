export const dynamic = "force-dynamic";

import { product, formatMNT } from "@/lib/config";
import OrderForm from "./OrderForm";

export default function Home() {
  return (
    <main className="wrap">
      <header className="top">
        <span className="logo">{product.shopName}</span>
        {product.contactPhone && <a href={`tel:${product.contactPhone}`}>☎ {product.contactPhone}</a>}
      </header>

      <div className="grid">
        <section>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="hero-img" src={product.imageUrl} alt={product.name} />
        </section>

        <section className="card" id="order">
          <h1>{product.name}</h1>
          <p className="tagline">{product.tagline}</p>
          <div className="price">
            <b>{formatMNT(product.price)}</b>
            {product.oldPrice && product.oldPrice > product.price && <s>{formatMNT(product.oldPrice)}</s>}
          </div>
          <ul className="features">
            {product.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <OrderForm price={product.price} maxQty={product.maxQty} requireAddress={product.requireAddress} />
        </section>
      </div>

      <section className="card" style={{ marginTop: 24 }}>
        <h2 style={{ marginTop: 0 }}>Дэлгэрэнгүй</h2>
        <p className="desc">{product.description}</p>
      </section>

      <footer>
        © {new Date().getFullYear()} {product.shopName}
      </footer>
    </main>
  );
}
