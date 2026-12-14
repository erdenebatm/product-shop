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

/** Үлдэгдэлд багтах хамгийн их төлбөртэй тоо (үнэгүй ширхэгийг оруулаад). stock = null бол хязгааргүй. */
export function maxPaidForStock(maxQty: number, stock: number | null, p: Promo) {
  if (stock === null) return maxQty;
  let q = Math.min(maxQty, Math.max(0, stock));
  while (q > 0 && q + freeUnits(q, p) > stock) q--;
  return q;
}

/** Үлдэгдэл гэж тооцох ширхэг: төлбөртэй + үнэгүй */
export const unitsFor = (qty: number, p: Promo) => qty + freeUnits(qty, p);
