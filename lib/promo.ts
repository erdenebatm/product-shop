// "N авбал M үнэгүй" урамшуулал (сервер ба браузерт хоёуланд)
export type Promo = { buy: number; free: number };

export const promoActive = (p: Promo) => p.buy >= 1 && p.free >= 1;

/** Төлбөртэй тоо ширхэгт ногдох үнэгүй ширхэг: 2+1 бол 2→1, 3→1, 4→2 */
export function freeUnits(qty: number, p: Promo) {
  return promoActive(p) ? Math.floor(qty / p.buy) * p.free : 0;
}

/** Дахиад хэдийг нэмбэл дараагийн үнэгүй ширхэг гарах вэ */
export function untilNextFree(qty: number, p: Promo) {
  if (!promoActive(p)) return 0;
  const r = qty % p.buy;
  return r === 0 ? 0 : p.buy - r;
}

export const promoLabel = (p: Promo) => `${p.buy}+${p.free}`;

/**
 * Нэг захиалгын бодит дээд тоо. Урамшуулал асаалттай бол дор хаяж урамшууллын тоо (2+1 бол 2)
 * байна — эс бөгөөс худалдан авагч урамшуулалд хамрагдах боломжгүй.
 */
export function effectiveMaxQty(maxQty: number, p: Promo) {
  const m = Number.isFinite(maxQty) && maxQty >= 1 ? Math.floor(maxQty) : 10;
  return promoActive(p) ? Math.max(m, p.buy) : m;
}

/**
 * Нөөцөд багтах хамгийн их төлбөртэй тоо. Бэлгийн (үнэгүй) ширхэг нөөцөд багтахгүй бол
 * нөөц ирэхэд хүргэнэ (deferredFree) тул энд тоологдохгүй. stock = null бол хязгааргүй.
 */
export function maxPaidForStock(maxQty: number, stock: number | null, _p?: Promo) {
  if (stock === null) return maxQty;
  return Math.max(0, Math.min(maxQty, stock));
}

/** Одоогийн нөөцөд багтахгүй, дараа хүргэх бэлгийн ширхэг */
export function deferredFree(qty: number, stock: number | null, p: Promo) {
  if (stock === null) return 0;
  const free = freeUnits(qty, p);
  return Math.min(free, Math.max(0, qty + free - Math.max(0, stock)));
}

/** Үлдэгдэл гэж тооцох ширхэг: төлбөртэй + үнэгүй */
export const unitsFor = (qty: number, p: Promo) => qty + freeUnits(qty, p);
