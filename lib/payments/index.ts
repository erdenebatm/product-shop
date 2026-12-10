import type { PaymentProvider } from "./types";
import { mockProvider } from "./mock";
import { minuProvider, isMinupayConfigured } from "./minu";
import { qpayProvider } from "./qpay";
import crypto from "crypto";

const providers: Record<string, PaymentProvider> = {
  mock: mockProvider,
  minu: minuProvider,
  qpay: qpayProvider,
};

export function getProvider(name?: string): PaymentProvider {
  // PAYMENT_PROVIDER заагаагүй бол: MinuPay-ийн нэвтрэх мэдээлэл байвал minu, үгүй бол туршилтын mock
  const key = (name || process.env.PAYMENT_PROVIDER || (isMinupayConfigured() ? "minu" : "mock")).toLowerCase();
  const p = providers[key];
  if (!p) throw new Error(`Тодорхойгүй PAYMENT_PROVIDER: ${key}`);
  return p;
}

export const isMockMode = () => getProvider().name === "mock";

// Callback URL-д хавсаргах гарын үсэг — хүссэн хүн callback дуудаж болохгүй.
export function callbackToken(orderId: string) {
  const secret = process.env.CALLBACK_SECRET || process.env.DATABASE_URL || "dev-secret";
  return crypto.createHmac("sha256", secret).update(orderId).digest("hex").slice(0, 32);
}
