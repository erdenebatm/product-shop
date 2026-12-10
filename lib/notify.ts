import { getOrder } from "./db";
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

/** Төлбөр төлөгдмөгц */
export async function notifyPaid(orderId: string) {
  const o = await getOrder(orderId);
  if (!o) return;
  const r = await sendAdminEmail(`🛒 Шинэ захиалга №${no(o.id)} — ${formatMNT(o.amount)}`, [
    ["Бүтээгдэхүүн", `${esc(o.product_name || "")} × ${o.quantity}`],
    ["Дүн", esc(formatMNT(o.amount))],
    ["Утас", tel(o.phone)],
    ["Хаяг", o.address ? esc(o.address) : `<span style="color:#b42318">Хараахан оруулаагүй</span>`],
    ["Төлөв", "Төлсөн · Хүргэх"],
  ]);
  if (!r.ok) console.warn("Захиалгын имэйл илгээгдсэнгүй:", r.detail);
}

/** Худалдан авагч хүргэлтийн хаягаа оруулмагц */
export async function notifyAddress(orderId: string) {
  const o = await getOrder(orderId);
  if (!o) return;
  const r = await sendAdminEmail(`📦 Хүргэлтийн хаяг ирлээ №${no(o.id)}`, [
    ["Хаяг", esc(o.address || "")],
    ["Утас", tel(o.phone)],
    ["Бүтээгдэхүүн", `${esc(o.product_name || "")} × ${o.quantity}`],
    ["Дүн", esc(formatMNT(o.amount))],
  ]);
  if (!r.ok) console.warn("Хаягийн имэйл илгээгдсэнгүй:", r.detail);
}
