"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { setSetting } from "@/lib/settings";
import { getShop, type Product } from "@/lib/product";
import { endSession, passwordMatches, requireAdmin, startSession } from "@/lib/admin-auth";
import { getProvider } from "@/lib/payments";
import { minupayHealth } from "@/lib/payments/minu";

const str = (f: FormData, k: string, max = 2000) => String(f.get(k) ?? "").trim().slice(0, max);

export async function login(form: FormData) {
  if (!passwordMatches(str(form, "password", 200))) {
    await new Promise((r) => setTimeout(r, 600)); // таах оролдлогыг удаашруулна
    redirect("/admin/login?e=1");
  }
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export async function saveProduct(form: FormData) {
  await requireAdmin();
  const price = Math.round(Number(str(form, "price").replace(/[\s,]/g, "")));
  const oldRaw = str(form, "oldPrice").replace(/[\s,]/g, "");
  const oldPrice = oldRaw ? Math.round(Number(oldRaw)) : null;
  const maxQty = Math.round(Number(str(form, "maxQty") || 10));
  const name = str(form, "name", 120);

  if (!name) redirect("/admin/product?e=" + encodeURIComponent("Нэрээ оруулна уу"));
  if (!Number.isFinite(price) || price < 1 || price > 100_000_000)
    redirect("/admin/product?e=" + encodeURIComponent("Үнэ буруу байна"));
  if (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice < 0))
    redirect("/admin/product?e=" + encodeURIComponent("Хуучин үнэ буруу байна"));

  const imageId = str(form, "imageId", 64) || null;
  const next: Product = {
    name,
    tagline: str(form, "tagline", 200),
    description: str(form, "description", 5000),
    price,
    oldPrice: oldPrice || null,
    features: str(form, "features", 2000)
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12),
    maxQty: Number.isFinite(maxQty) ? Math.min(Math.max(maxQty, 1), 999) : 10,
    imageId,
    active: form.get("active") === "on",
  };
  await setSetting("product", next);

  // Ашиглагдахгүй болсон зургуудыг цэвэрлэнэ (нэг бүтээгдэхүүн — нэг зураг)
  const sql = await db();
  if (imageId) await sql`DELETE FROM images WHERE id <> ${imageId}`;
  else await sql`DELETE FROM images`;

  revalidatePath("/", "layout");
  redirect("/admin/product?m=saved");
}

export async function saveShop(form: FormData) {
  await requireAdmin();
  const cur = await getShop();
  await setSetting("shop", {
    ...cur,
    shopName: str(form, "shopName", 80) || cur.shopName,
    contactPhone: str(form, "contactPhone", 30),
  });
  revalidatePath("/", "layout");
  redirect("/admin/settings?m=saved");
}

export async function setDelivered(form: FormData) {
  await requireAdmin();
  const id = str(form, "id", 64);
  const on = form.get("on") === "1";
  const back = str(form, "back", 300) || "/admin/orders";
  const sql = await db();
  if (on) await sql`UPDATE orders SET delivered_at = now() WHERE id = ${id} AND status = 'paid'`;
  else await sql`UPDATE orders SET delivered_at = NULL WHERE id = ${id}`;
  revalidatePath("/admin", "layout");
  redirect(back.startsWith("/admin") ? back : "/admin/orders");
}

export async function testPayment() {
  await requireAdmin();
  const p = getProvider();
  let msg: string;
  if (p.name === "minu") {
    const h = await minupayHealth();
    msg = h.ok ? "ok:" + h.detail : "err:" + h.detail;
  } else if (p.name === "mock") {
    msg = "err:Туршилтын горим идэвхтэй байна (жинхэнэ төлбөр татахгүй)";
  } else {
    msg = "ok:" + p.name.toUpperCase() + " тохируулагдсан";
  }
  redirect("/admin/settings?t=" + encodeURIComponent(msg));
}

