import { db, getOrder } from "./db";
import { formatMNT } from "./config";
import { getShop } from "./product";

/**
 * Админд имэйл мэдэгдэл (Resend). Тохиргоо:
 *   RESEND_API_KEY — Vercel env (нууц)
 *   EMAIL_FROM     — (сонголттой) баталгаажсан домэйн бол "Дэлгүүр <shop@domain.mn>"
 *                    Байхгүй бол onboarding@resend.dev — зөвхөн Resend бүртгэлийн имэйл рүү хүрнэ
 *   Хүлээн авах хаяг — Админ → Тохиргоо → "Мэдэгдэл авах имэйл"
 */
const siteUrl = () =>
  (process.env.APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "")).replace(/\/$/, "");

/** Илгээгч: EMAIL_FROM env > Тохиргоо дахь хаяг (жишээ нь noreply@mydata.mn) > onboarding@resend.dev */
function senderFor(shop: { shopName: string; emailFrom?: string }) {
  if (process.env.EMAIL_FROM) return process.env.EMAIL_FROM;
  const name = shop.shopName.replace(/[<>"]/g, "");
  const addr = (shop.emailFrom || "").trim();
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(addr) ? `${name} <${addr}>` : `${name} <onboarding@resend.dev>`;
}

export function emailConfigured() {
  return !!process.env.RESEND_API_KEY;
}

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendAdminEmail(subject: string, rows: [string, string][], extra = ""): Promise<{ ok: boolean; detail: string }> {
  const key = process.env.RESEND_API_KEY;
  const shop = await getShop();
  const to = (shop.notifyEmail || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!key) return { ok: false, detail: "RESEND_API_KEY тохируулаагүй байна" };
  if (!to.length) return { ok: false, detail: "Мэдэгдэл авах имэйл оруулаагүй байна" };

  const site = siteUrl();
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:520px;margin:0 auto;color:#0e1b2e">
  <div style="font-size:13px;color:#5f6b7a;margin-bottom:6px">${esc(shop.shopName)}</div>
  <h2 style="margin:0 0 16px;font-size:20px">${esc(subject)}</h2>
  <table style="width:100%;border-collapse:collapse;font-size:15px">
    ${rows.map(([k, v]) => `<tr><td style="padding:8px 0;color:#5f6b7a;border-bottom:1px solid #e5e7eb;width:38%">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #e5e7eb;font-weight:600">${v}</td></tr>`).join("")}
  </table>
  ${extra}
  ${site ? `<p style="margin:22px 0 0"><a href="${site}/admin/orders?f=deliver" style="display:inline-block;background:#1456e0;color:#fff;text-decoration:none;font-weight:700;padding:12px 18px;border-radius:10px">Админ руу орох</a></p>` : ""}
</div>`;
  const text = `${subject}\n\n${rows.map(([k, v]) => `${k}: ${v.replace(/<[^>]+>/g, "")}`).join("\n")}${site ? `\n\n${site}/admin/orders` : ""}`;

  try {
    const r = await fetch(`${process.env.RESEND_API_URL || "https://api.resend.com"}/emails`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: senderFor(shop),
        to,
        subject,
        html,
        text,
      }),
      cache: "no-store",
    });
    if (!r.ok) return { ok: false, detail: `Resend ${r.status}: ${(await r.text()).slice(0, 200)}` };
    const j = (await r.json().catch(() => ({}))) as { id?: string };
    return { ok: true, detail: `Resend хүлээн авлаа → ${to.join(", ")}${j.id ? ` · id: ${j.id}` : ""}` };
  } catch (e) {
    return { ok: false, detail: String(e instanceof Error ? e.message : e).slice(0, 200) };
  }
}

const no = (id: string) => id.slice(0, 8).toUpperCase();
const tel = (p: string) => `<a href="tel:${esc(p)}" style="color:#1456e0">${esc(p)}</a>`;

/** Нэг захиалгад нэг л удаа "notified" тэмдэглэнэ (зэрэг ирсэн хүсэлтүүдээс давхар имэйл явахгүй) */
async function claim(orderId: string): Promise<boolean> {
  const sql = await db();
  const rows = (await sql`UPDATE orders SET notified_at = now() WHERE id = ${orderId} AND status = 'paid' AND notified_at IS NULL RETURNING id`) as { id: string }[];
  return rows.length > 0;
}

async function release(orderId: string) {
  const sql = await db();
  await sql`UPDATE orders SET notified_at = NULL WHERE id = ${orderId}`;
}

/**
 * Захиалга бүрт НЭГ имэйл:
 *  - reason "address": худалдан авагч хаягаа оруулмагц (хаягтай бүрэн мэдээлэл)
 *  - reason "timeout": төлсөн ч 15 минутын дотор хаяг ирээгүй (захиалга алдагдахгүйн тулд)
 * Хэрэв timeout-ийн имэйл аль хэдийн явсан бол хаяг ирэхэд л богино "хаяг ирлээ" имэйл очно.
 */
export async function notifyOrder(orderId: string, reason: "address" | "timeout", hadAddress = false) {
  const o = await getOrder(orderId);
  if (!o || o.status !== "paid") return;

  if (await claim(orderId)) {
    const r = await sendAdminEmail(`${o.is_preorder ? "⏳ Урьдчилсан захиалга" : "🛒 Шинэ захиалга"} №${no(o.id)} — ${formatMNT(o.amount)}`, [
      ["Бүтээгдэхүүн", `${esc(o.product_name || "")}${o.size ? ` · <b>${esc(o.size)}</b>` : ""} × ${o.quantity}${o.free_qty ? ` <b style="color:#067647">+${o.free_qty} үнэгүй</b> (нийт ${o.quantity + o.free_qty})` : ""}`],
      ["Дүн", esc(formatMNT(o.amount))],
      ["Утас", tel(o.phone)],
      ["Хаяг", o.address ? esc(o.address) : `<span style="color:#b42318">Оруулаагүй (15 мин болсон) — утсаар холбогдоно уу</span>`],
      ["Төлөв", o.is_preorder ? "Төлсөн · Урьдчилсан (нөөц ирэхэд хүргэнэ)" : "Төлсөн · Хүргэх"],
      ...(o.free_later > 0 ? ([["Бэлэг", `<b style="color:#c2410c">🎁 ${o.free_later} ширхэгийг нөөц ирэхэд хүргэнэ</b>`]] as [string, string][]) : []),
    ]);
    if (!r.ok) {
      console.warn("Захиалгын имэйл илгээгдсэнгүй:", r.detail);
      await release(orderId); // дараагийн оролдлогод дахин илгээнэ
    }
    return;
  }

  // Хаяггүйгээр (15 мин) мэдэгдсэн захиалгад хаяг АНХ удаа ирвэл л нэмж мэдэгдэнэ.
  // Хаяг засахад имэйл явахгүй (админд харагдана).
  if (reason === "address" && o.address && !hadAddress) {
    const r = await sendAdminEmail(`📦 Хүргэлтийн хаяг ирлээ №${no(o.id)}`, [
      ["Хаяг", esc(o.address)],
      ["Утас", tel(o.phone)],
      ["Бүтээгдэхүүн", `${esc(o.product_name || "")}${o.size ? ` · <b>${esc(o.size)}</b>` : ""} × ${o.quantity}${o.free_qty ? ` <b style="color:#067647">+${o.free_qty} үнэгүй</b> (нийт ${o.quantity + o.free_qty})` : ""}`],
    ]);
    if (!r.ok) console.warn("Хаягийн имэйл илгээгдсэнгүй:", r.detail);
  }
}

/**
 * Хаяг 15 минут ирээгүй төлсөн захиалгуудыг шалгаж имэйл илгээнэ.
 * Cron-гүй тул сайтад ирсэн хүсэлтүүдээр (минутад хамгийн ихдээ нэг удаа) ажиллана.
 */
let lastSweep = 0;
export async function sweepNotifications() {
  if (!emailConfigured()) return;
  // Нэг серверийн дотор минутад нэгээс олон удаа DB-г ч шалгахгүй
  if (Date.now() - lastSweep < 60_000) return;
  lastSweep = Date.now();
  const sql = await db();
  const claimed = (await sql`
    INSERT INTO settings (key, value) VALUES ('notify_sweep', jsonb_build_object('at', now()))
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
      WHERE (settings.value->>'at')::timestamptz < now() - interval '60 seconds'
    RETURNING key`) as { key: string }[];
  if (!claimed.length) return;
  const due = (await sql`
    SELECT id FROM orders
    WHERE status = 'paid' AND notified_at IS NULL AND address IS NULL
      AND paid_at < now() - interval '15 minutes' AND paid_at > now() - interval '3 days'
    ORDER BY paid_at LIMIT 10`) as { id: string }[];
  for (const r of due) await notifyOrder(r.id, "timeout");
}
