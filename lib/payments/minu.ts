import type { PaymentProvider } from "./types";

/**
 * MinuPay (api.minu.mn) — mydata.mn дээр ажиллаж буй холболттой ижил.
 *
 * Нэвтрэх мэдээллийг КОДОНД БИЧИХГҮЙ — Vercel → Settings → Environment Variables-д:
 *   MINUPAY_USERNAME       — нэвтрэх нэр (мерчантын код)
 *   MINUPAY_PASSWORD       — нууц үг
 *   MINUPAY_MERCHANT_CODE  — мерчантын код
 *   (сонголттой) MINUPAY_BASE_URL — анхдагч https://api.minu.mn
 *
 * Анхаарах зүйлс (mydata.mn-ийн туршлагаас):
 *  - checkInvoice-ийн гадна талын status "000" нь зөвхөн дуудлага амжилттай гэсэн үг.
 *    Төлөгдсөн = entity.status === "000" БА entity.amount захиалгын дүнтэй тэнцүү.
 *  - Invoice бүрийн webhook-ийг MinuPay бараг дууддаггүй тул төлөвийг polling-оор шалгана.
 *  - qPay_QRcode=null агуулсан банкны deeplink ажилладаггүй тул харуулахгүй.
 */

const env = (k: string, alt?: string) => process.env[k] || (alt ? process.env[alt] : undefined) || "";
const base = () => (env("MINUPAY_BASE_URL") || "https://api.minu.mn").replace(/\/$/, "");
const cfg = () => ({
  username: env("MINUPAY_USERNAME", "MINU_USERNAME"),
  password: env("MINUPAY_PASSWORD", "MINU_PASSWORD"),
  merchantCode: env("MINUPAY_MERCHANT_CODE", "MINU_MERCHANT_CODE"),
});

export function isMinupayConfigured() {
  const c = cfg();
  return !!(c.username && c.password && c.merchantCode);
}

type MinuResponse<T> = { status: string; message: string; entity: T };

type MinuDeeplink = {
  deeplinkId: string | number;
  deeplinkName?: string;
  deeplinkDesc?: string;
  deeplinkLink: string;
  enableFlag: string;
  orderView: number;
  image?: string;
};

type MinuInvoice = {
  mainQr: string;
  deeplinkList: MinuDeeplink[];
  invoiceNumber: string;
  qpayQr?: string | null;
};

let cached: { token: string; exp: number } | null = null;

async function post<T>(path: string, body: unknown, token?: string): Promise<MinuResponse<T>> {
  const res = await fetch(base() + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const text = await res.text();
  let j: MinuResponse<T>;
  try {
    j = JSON.parse(text);
  } catch {
    throw new Error(`MinuPay ${path} ${res.status}: ${text.slice(0, 200)}`);
  }
  if (!res.ok) throw new Error(`MinuPay ${path} ${res.status}: ${j.message || text.slice(0, 200)}`);
  return j;
}

async function token(force = false) {
  if (!force && cached && cached.exp > Date.now()) return cached.token;
  const { username, password } = cfg();
  if (!username || !password) throw new Error("MINUPAY_USERNAME / MINUPAY_PASSWORD тохируулаагүй байна");
  const r = await post<string>("/deeplink/login", { username, password });
  if (r.status !== "000" || !r.entity) throw new Error(`MinuPay нэвтрэлт амжилтгүй: ${r.message}`);
  // Токен 30 минут хүчинтэй — 25 минутын дараа шинэчилнэ
  cached = { token: r.entity, exp: Date.now() + 25 * 60_000 };
  return cached.token;
}

/** Токен хугацаа дууссан бол нэг удаа дахин нэвтэрч оролдоно. */
async function authed<T>(path: string, body: unknown): Promise<MinuResponse<T>> {
  try {
    return await post<T>(path, body, await token());
  } catch (e) {
    if (String(e).includes(" 401")) return post<T>(path, body, await token(true));
    throw e;
  }
}

/** Админы тохиргоо хуудсанд: MinuPay-д нэвтэрч чадаж буйг шалгана (нэхэмжлэх үүсгэхгүй). */
export async function minupayHealth(): Promise<{ ok: boolean; detail: string }> {
  if (!isMinupayConfigured()) return { ok: false, detail: "MINUPAY_* хувьсагч дутуу байна" };
  try {
    await token(true);
    return { ok: true, detail: "MinuPay-д амжилттай нэвтэрлээ" };
  } catch (e) {
    return { ok: false, detail: String(e instanceof Error ? e.message : e).slice(0, 200) };
  }
}

const usable = (d: MinuDeeplink) =>
  d.enableFlag === "1" && !!d.deeplinkLink && !/qPay_QRcode=\s*(null|undefined)?\s*$/i.test(d.deeplinkLink);

export const minuProvider: PaymentProvider = {
  name: "minu",

  async createInvoice({ orderId, amount, callbackUrl }) {
    const { merchantCode } = cfg();
    if (!merchantCode) throw new Error("MINUPAY_MERCHANT_CODE тохируулаагүй байна");
    const r = await authed<MinuInvoice>("/deeplink/subMerchant/createInvoice", {
      // referenceNumber давтагдахгүй байх ёстой
      referenceNumber: `shop-${orderId.slice(0, 8)}-${Date.now()}`,
      amount,
      merchantCode,
      webhook: callbackUrl,
    });
    const inv = r.entity;
    if (r.status !== "000" || !inv?.invoiceNumber) throw new Error(`MinuPay invoice алдаа: ${r.message}`);

    return {
      invoiceId: inv.invoiceNumber,
      qrText: inv.mainQr,
      deeplinks: (inv.deeplinkList || [])
        .filter(usable)
        .sort((a, b) => a.orderView - b.orderView)
        .map((d) => ({
          name: d.deeplinkDesc || d.deeplinkName || "Банк",
          logo: d.image ? `https://cdn.minu.mn/img/${d.image}` : undefined,
          link: d.deeplinkLink,
        })),
    };
  },

  async isPaid(invoiceId, expectedAmount) {
    const r = await authed<{ status: string | null; amount?: number | string; processFlow?: string } | null>(
      "/deeplink/subMerchant/checkInvoice",
      { merchantCode: cfg().merchantCode, invoiceNumber: invoiceId }
    );
    const e = r.entity;
    return r.status === "000" && e?.status === "000" && Math.round(Number(e.amount)) === expectedAmount;
  },
};
