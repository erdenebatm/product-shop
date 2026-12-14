// Захиалгын төлөв (сервер ба браузерт хоёуланд нь ашиглагдана)
export type OrderState = "pending" | "paid" | "shipped" | "delivered" | "cancelled";

export function orderState(o: { status: string; shipped_at?: string | null; delivered_at?: string | null }): OrderState {
  if (o.status === "paid") return o.delivered_at ? "delivered" : o.shipped_at ? "shipped" : "paid";
  return o.status === "pending" ? "pending" : "cancelled";
}

/** Админд харагдах нэр */
export const ADMIN_LABEL: Record<OrderState, string> = {
  pending: "Төлбөр хүлээж буй",
  paid: "Хүргэх",
  shipped: "Хүргэлтэнд гарсан",
  delivered: "Хүргэсэн",
  cancelled: "Цуцалсан",
};

/** Худалдан авагчид харагдах нэр */
export const CUSTOMER_LABEL: Record<OrderState, string> = {
  pending: "Төлбөр хүлээгдэж байна",
  paid: "Бэлтгэж байна",
  shipped: "Хүргэлтэнд гарсан",
  delivered: "Хүргэгдсэн",
  cancelled: "Цуцлагдсан",
};

/** Худалдан авагчийн хуудсанд харуулах алхмууд */
export const STEPS: { key: OrderState; label: string }[] = [
  { key: "paid", label: "Төлсөн" },
  { key: "shipped", label: "Хүргэлтэнд гарсан" },
  { key: "delivered", label: "Хүргэгдсэн" },
];

export const stepIndex = (s: OrderState) => (s === "delivered" ? 2 : s === "shipped" ? 1 : s === "paid" ? 0 : -1);

export const normPhone = (s: string) => s.replace(/[\s-]/g, "").replace(/^\+976/, "");

/** Урьдчилсан захиалгыг худалдан авагчид харуулах нэр */
export function customerLabel(state: OrderState, preorder: boolean) {
  if (preorder && state === "paid") return "Урьдчилсан · Нөөц хүлээж байна";
  return CUSTOMER_LABEL[state];
}
