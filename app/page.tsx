// Нүүр хуудсыг урьдчилан бэлдэж CDN-ээс шууд өгнө. Админд хадгалахад тэр даруй шинэчлэгдэнэ
// (revalidatePath), мөн 10 минут тутам автоматаар шалгана.
export const revalidate = 600;

import Link from "next/link";
import { getHomeProduct, getShop, listProducts } from "@/lib/product";
import ProductView from "./ProductView";

export default async function Home() {
  const [product, shop, all] = await Promise.all([getHomeProduct(), getShop(), listProducts()]);
  if (!product) {
    return (
      <main className="wrap" style={{ textAlign: "center", paddingTop: 80 }}>
        <h1>{shop.shopName}</h1>
        <p className="muted">Удахгүй бүтээгдэхүүн нэмэгдэнэ.</p>
        <Link href="/track">Захиалга шалгах</Link>
      </main>
    );
  }
  const otherCount = all.filter((p) => p.id !== product.id && p.active).length;
  return <ProductView product={product} shop={shop} variant="home" otherCount={otherCount} />;
}
