import type { PaymentData } from "../db";

export type CreateInvoiceInput = {
  orderId: string;
  amount: number;
  description: string;
  callbackUrl: string;
  returnUrl: string;
  customerPhone: string;
};

export type CreateInvoiceResult = PaymentData & { invoiceId: string };

export interface PaymentProvider {
  name: string;
  createInvoice(input: CreateInvoiceInput): Promise<CreateInvoiceResult>;
  /** Нэхэмжлэх төлөгдсөн эсэхийг провайдераас шууд шалгана (callback-д найдахгүй). */
  isPaid(invoiceId: string, expectedAmount: number): Promise<boolean>;
}
