import type { Metadata } from "next";
import Link from "next/link";
import { getShop } from "@/lib/product";
import TrackClient from "./TrackClient";
import NoSave from "../NoSave";

// Хуудсыг урьдчилан бэлдэж CDN-ээс шууд өгнө; хайлтыг браузер дээрээс API-аар хийнэ (хуудас дахин ачаалагдахгүй)
export const revalidate = 600;
export const metadata: Metadata = { title: "Захиалга шалгах", robots: { index: false } };

export default async function TrackPage() {
  const shop = await getShop();
  return (
    <main className="wrap narrow">
      <NoSave />
      <header className="top">
        <Link href="/" className="logo" style={{ color: "inherit", textDecoration: "none" }}>{shop.shopName}</Link>
        {shop.contactPhone && <a href={`tel:${shop.contactPhone}`}>☎ {shop.contactPhone}</a>}
      </header>
      <TrackClient contactPhone={shop.contactPhone} />
    </main>
  );
}
