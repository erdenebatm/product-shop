import type { PaymentProvider } from "./types";

/**
 * MinuPay (Mongol iD Group) адаптер.
 *
 * ⚠️ MinuPay-ийн merchant API-ийн баримт бичиг олон нийтэд нээлттэй байхгүй тул
 * endpoint-уудыг ТААМАГЛАЖ бичээгүй. MyData дээр ашиглаж буй гэрээ/API баримтаас
 * доорх 2 функцийг бөглөхөд л систем бүхэлдээ ажиллана.
 *
 * Нэвтрэх мэдээллийг КОДОНД БИЧИХГҮЙ — Vercel → Settings → Environment Variables-д:
 *   MINU_MERCHANT_CODE  — мерчантын код
 *   MINU_USERNAME       — нэвтрэх нэр
 *   MINU_PASSWORD       — нууц үг
 *   MINU_TERMINAL_ID    — терминалын дугаар
 *   MINU_API_URL        — API-ийн үндсэн хаяг (баримтаас)
 */
export const minuConfig = () => ({
  apiUrl: process.env.MINU_API_URL || "",
  merchantCode: process.env.MINU_MERCHANT_CODE || "",
  username: process.env.MINU_USERNAME || "",
  password: process.env.MINU_PASSWORD || "",
  terminalId: process.env.MINU_TERMINAL_ID || "",
});

function notConfigured(): never {
  throw new Error(
    "MinuPay адаптер бөглөгдөөгүй байна: lib/payments/minu.ts-д MinuPay API-ийн нэхэмжлэх үүсгэх, төлөлт шалгах дуудлагыг нэмнэ үү."
  );
}

export const minuProvider: PaymentProvider = {
  name: "minu",
  async createInvoice(_input) {
    // TODO(MinuPay): нэхэмжлэх үүсгэх API-г дуудаад дараах хэлбэрт буцаана:
    // return { invoiceId, qrText?, qrImage?, payUrl?, deeplinks? }
    // - qrText: QR болгон харуулах текст
    // - payUrl: MinuPay-ийн төлбөрийн хуудас руу шилжүүлэх холбоос (байвал)
    // - callback: _input.callbackUrl-г MinuPay-д webhook болгон дамжуулна
    return notConfigured();
  },
  async isPaid(_invoiceId, _expectedAmount) {
    // TODO(MinuPay): нэхэмжлэхийн төлөвийг шалгаад төлөгдсөн бол true буцаана.
    return notConfigured();
  },
};
