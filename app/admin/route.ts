import { db, type Order } from "@/lib/db";
import { formatMNT, product } from "@/lib/config";
import crypto from "crypto";

export const dynamic = "force-dynamic";

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function authorized(req: Request) {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return false;
  const h = req.headers.get("authorization") || "";
  if (!h.startsWith("Basic ")) return false;
  const given = Buffer.from(h.slice(6), "base64").toString().split(":").slice(1).join(":");
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(pass).digest();
  return crypto.timingSafeEqual(a, b);
}

// /admin — захиалгын жагсаалт. Нэвтрэх нэр: дурын, нууц үг: ADMIN_PASSWORD
export async function GET(req: Request) {
  if (!process.env.ADMIN_PASSWORD) return new Response("ADMIN_PASSWORD тохируулаагүй байна", { status: 503 });
  if (!authorized(req))
    return new Response("Нэвтрэх шаардлагатай", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="admin", charset="UTF-8"' } });

  const sql = await db();
  const rows = (await sql`SELECT * FROM orders ORDER BY created_at DESC LIMIT 500`) as Order[];
  const paid = rows.filter((r) => r.status === "paid");
  const revenue = paid.reduce((s, r) => s + r.amount, 0);

  const tr = rows
    .map(
      (r) => `<tr class="${esc(r.status)}">
      <td>${esc(new Date(r.created_at).toLocaleString("mn-MN", { timeZone: "Asia/Ulaanbaatar" }))}</td>
      <td><b>${esc(r.status === "paid" ? "Төлсөн" : r.status === "pending" ? "Хүлээгдэж буй" : r.status)}</b></td>
      <td>${esc(r.customer_name)}</td><td><a href="tel:${esc(r.phone)}">${esc(r.phone)}</a></td>
      <td>${esc(r.email)}</td><td>${esc(r.address)}</td><td>${esc(r.note)}</td>
      <td>${r.quantity}</td><td>${esc(formatMNT(r.amount))}</td><td>${esc(r.id.slice(0, 8).toUpperCase())}</td></tr>`
    )
    .join("");

  const html = `<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Захиалгууд — ${esc(product.shopName)}</title>
<style>body{font-family:system-ui,sans-serif;margin:16px;color:#0f172a}table{border-collapse:collapse;width:100%;font-size:14px}
td,th{border-bottom:1px solid #e2e8f0;padding:8px;text-align:left;vertical-align:top}th{background:#f1f5f9;position:sticky;top:0}
tr.paid td:nth-child(2){color:#166534}tr.pending td{color:#94a3b8}.scroll{overflow-x:auto}.kpi{display:flex;gap:24px;margin:12px 0 20px}
.kpi div{background:#f1f5f9;border-radius:12px;padding:12px 16px}.kpi b{display:block;font-size:22px}</style></head><body>
<h2>Захиалгууд</h2>
<div class="kpi"><div>Төлсөн захиалга<b>${paid.length}</b></div><div>Орлого<b>${esc(formatMNT(revenue))}</b></div><div>Нийт оролдлого<b>${rows.length}</b></div></div>
<div class="scroll"><table><thead><tr><th>Огноо</th><th>Төлөв</th><th>Нэр</th><th>Утас</th><th>Имэйл</th><th>Хаяг</th><th>Тэмдэглэл</th><th>Тоо</th><th>Дүн</th><th>№</th></tr></thead>
<tbody>${tr || '<tr><td colspan="10">Захиалга алга</td></tr>'}</tbody></table></div></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
