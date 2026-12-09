import type { PaymentProvider } from "./types";

// QPay Merchant API v2 (нөөц сонголт). Шаардлагатай env:
// QPAY_USERNAME, QPAY_PASSWORD, QPAY_INVOICE_CODE, (сонголттой) QPAY_BASE_URL
const base = () => process.env.QPAY_BASE_URL || "https://merchant.qpay.mn";

let cached: { token: string; exp: number } | null = null;

async function token() {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const auth = Buffer.from(`${process.env.QPAY_USERNAME}:${process.env.QPAY_PASSWORD}`).toString("base64");
  const res = await fetch(`${base()}/v2/auth/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`QPay token алдаа: ${res.status} ${await res.text()}`);
  const j = await res.json();
  const e = Number(j.expires_in) || 3000;
  // QPay заримдаа unix timestamp, заримдаа секундээр буцаадаг
  cached = { token: j.access_token, exp: e > 1e9 ? e * 1000 : Date.now() + e * 1000 };
  return cached.token;
}

async function call(path: string, body: unknown) {
  const res = await fetch(`${base()}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`QPay ${path} алдаа: ${res.status} ${await res.text()}`);
  return res.json();
}

export const qpayProvider: PaymentProvider = {
  name: "qpay",
  async createInvoice({ orderId, amount, description, callbackUrl }) {
    const j = await call("/v2/invoice", {
      invoice_code: process.env.QPAY_INVOICE_CODE,
      sender_invoice_no: orderId,
      invoice_receiver_code: "terminal",
      invoice_description: description,
      amount,
      callback_url: callbackUrl,
    });
    return {
      invoiceId: j.invoice_id,
      qrText: j.qr_text,
      qrImage: j.qr_image,
      payUrl: j.qPay_shortUrl,
      deeplinks: (j.urls || []).map((u: { name: string; logo?: string; link: string }) => ({
        name: u.name,
        logo: u.logo,
        link: u.link,
      })),
    };
  },
  async isPaid(invoiceId, expectedAmount) {
    const j = await call("/v2/payment/check", {
      object_type: "INVOICE",
      object_id: invoiceId,
      offset: { page_number: 1, page_limit: 100 },
    });
    return Number(j.paid_amount || 0) >= expectedAmount;
  },
};
