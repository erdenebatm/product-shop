"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { setSetting } from "@/lib/settings";
import { consumeStock, restoreStock, setStock } from "@/lib/stock";
import type { Order } from "@/lib/db";
import { del } from "@vercel/blob";
import { MAX_MEDIA, getProduct, getShop, isBlobUrl, type Media, type Product } from "@/lib/product";
import { endSession, passwordMatches, requireAdmin, startSession } from "@/lib/admin-auth";
import { getProvider } from "@/lib/payments";
import { minupayHealth } from "@/lib/payments/minu";
import { sendAdminEmail } from "@/lib/notify";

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

  const media = parseMedia(str(form, "media", 20000));
  const prev = await getProduct();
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
    imageId: null,
    media,
    active: form.get("active") === "on",
    preorderEnabled: form.get("preorderEnabled") === "on",
    preorderNote: str(form, "preorderNote", 80),
    ...(form.get("promoOn") === "on"
      ? { promoBuy: clampInt(str(form, "promoBuy"), 1, 99, 2), promoFree: clampInt(str(form, "promoFree"), 1, 99, 1) }
      : { promoBuy: 0, promoFree: 0 }),
  };
  await setSetting("product", next);

  // Үлдэгдэл: зөвхөн админ утгыг өөрчилсөн үед хадгална (энэ хооронд төлбөрөөр хасагдсаныг дарж бичихгүй)
  const stockRaw = str(form, "stock", 12).replace(/[\s,]/g, "");
  if (stockRaw !== str(form, "stockOrig", 12)) {
    const n = Math.round(Number(stockRaw));
    await setStock(stockRaw === "" ? null : Number.isFinite(n) ? Math.max(0, Math.min(n, 1_000_000)) : null);
  }

  // Ашиглагдахгүй болсон зураг, бичлэгийг цэвэрлэнэ
  const sql = await db();
  const ids = media.flatMap((m) => (m.type === "image" ? [m.id] : []));
  if (ids.length) await sql`DELETE FROM images WHERE NOT (id = ANY(${ids}))`;
  else await sql`DELETE FROM images`;
  const keep = new Set(media.flatMap((m) => (m.type === "video" ? [m.url] : [])));
  const gone = prev.media.flatMap((m) => (m.type === "video" && !keep.has(m.url) ? [m.url] : []));
  if (gone.length && process.env.BLOB_READ_WRITE_TOKEN) {
    await del(gone).catch((e) => console.error("Blob устгахад алдаа:", e));
  }

  revalidatePath("/", "layout");
  redirect("/admin/product?m=saved");
}

function clampInt(v: string, min: number, max: number, dflt: number) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min ? Math.min(n, max) : dflt;
}

function parseMedia(raw: string): Media[] {
  let arr: unknown;
  try {
    arr = JSON.parse(raw || "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(arr)) return [];
  const out: Media[] = [];
  for (const m of arr as Record<string, unknown>[]) {
    if (m?.type === "image" && typeof m.id === "string" && /^[a-f0-9]{32}$/.test(m.id)) out.push({ type: "image", id: m.id });
    else if (m?.type === "video" && typeof m.url === "string" && isBlobUrl(m.url)) out.push({ type: "video", url: m.url });
    else if (m?.type === "youtube" && typeof m.id === "string" && /^[\w-]{11}$/.test(m.id)) out.push({ type: "youtube", id: m.id });
  }
  return out.slice(0, MAX_MEDIA);
}

export async function saveShop(form: FormData) {
  await requireAdmin();
  const cur = await getShop();
  await setSetting("shop", {
    ...cur,
    shopName: str(form, "shopName", 80) || cur.shopName,
    contactPhone: str(form, "contactPhone", 30),
    notifyEmail: str(form, "notifyEmail", 300)
      .split(/[,\s]+/)
      .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
      .slice(0, 5)
      .join(", "),
    emailFrom: /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(str(form, "emailFrom", 120)) ? str(form, "emailFrom", 120) : "",
  });
  revalidatePath("/", "layout");
  redirect("/admin/settings?m=saved");
}

/** Хүргэлтийн алхам: ship = хүргэлтэнд гаргах, deliver = хүргэсэн, undo = нэг алхам буцаах */
export async function setFulfillment(form: FormData) {
  await requireAdmin();
  const id = str(form, "id", 64);
  const step = str(form, "step", 10);
  const back = str(form, "back", 300) || "/admin/orders";
  const sql = await db();
  const units = (o: Order) => o.quantity + (o.free_qty || 0);
  if (step === "ship" || step === "deliver") {
    // Урьдчилсан захиалга анх удаа хүргэлтэнд гарах үед л нөөцөөс хасна
    const rows = (step === "ship"
      ? await sql`UPDATE orders SET shipped_at = now() WHERE id = ${id} AND status = 'paid' AND shipped_at IS NULL RETURNING *`
      : await sql`UPDATE orders SET delivered_at = now(), shipped_at = coalesce(shipped_at, now())
                  WHERE id = ${id} AND status = 'paid' AND delivered_at IS NULL
                  RETURNING *, (shipped_at = delivered_at) AS first_ship`) as (Order & { first_ship?: boolean })[];
    const o = rows[0];
    if (o?.is_preorder && (step === "ship" || o.first_ship)) await consumeStock(units(o));
  } else if (step === "undo") {
    const before = (await sql`SELECT * FROM orders WHERE id = ${id}`) as Order[];
    await sql`UPDATE orders SET
        delivered_at = NULL,
        shipped_at = CASE WHEN delivered_at IS NULL THEN NULL ELSE shipped_at END
      WHERE id = ${id}`;
    // Урьдчилсан захиалгыг "хүргэлтэнд гарсан" → "хүргэх" болгоход нөөцийг буцаана
    const b = before[0];
    if (b?.is_preorder && b.shipped_at && !b.delivered_at) await restoreStock(units(b));
  }
  revalidatePath("/");
  revalidatePath("/admin", "layout");
  redirect(back.startsWith("/admin") ? back : "/admin/orders");
}

/** Нөөц ирэхэд хүргэх бэлэг: on = хүргэсэн (нөөцөөс хасна), off = буцаах (нөөцөд нэмнэ) */
export async function setGift(form: FormData) {
  await requireAdmin();
  const id = str(form, "id", 64);
  const back = str(form, "back", 300) || "/admin/orders?f=pre";
  const sql = await db();
  if (form.get("on") === "1") {
    const r = (await sql`UPDATE orders SET gift_sent_at = now()
      WHERE id = ${id} AND status = 'paid' AND free_later > 0 AND gift_sent_at IS NULL RETURNING free_later`) as { free_later: number }[];
    if (r[0]) await consumeStock(r[0].free_later);
  } else {
    const r = (await sql`UPDATE orders SET gift_sent_at = NULL
      WHERE id = ${id} AND gift_sent_at IS NOT NULL RETURNING free_later`) as { free_later: number }[];
    if (r[0]) await restoreStock(r[0].free_later);
  }
  revalidatePath("/");
  revalidatePath("/admin", "layout");
  redirect(back.startsWith("/admin") ? back : "/admin/orders");
}

export async function testEmail() {
  await requireAdmin();
  const r = await sendAdminEmail("✅ Туршилтын имэйл", [["Мэдэгдэл", "Шинэ захиалга ирэхэд ийм имэйл очно."]]);
  redirect("/admin/settings?mail=" + encodeURIComponent((r.ok ? "ok:" : "err:") + r.detail));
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

