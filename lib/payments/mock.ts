import type { PaymentProvider } from "./types";

// Туршилтын горим: жинхэнэ мөнгө татахгүй. Захиалгын хуудсан дээр
// "Туршилтаар төлөх" товч гарна. Production-д PAYMENT_PROVIDER-ийг солино.
export const mockProvider: PaymentProvider = {
  name: "mock",
  async createInvoice({ orderId }) {
    return { invoiceId: "mock-" + orderId, qrText: "MOCK-PAYMENT-" + orderId };
  },
  async isPaid() {
    return false; // mock-д төлөлтийг /api/mock-pay шууд DB-д тэмдэглэнэ
  },
};
