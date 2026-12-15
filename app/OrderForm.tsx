"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { deferredFree, freeUnits, promoActive, untilNextFree, type Promo } from "@/lib/promo";

// Энэ төхөөрөмж дээр хийсэн захиалгуудыг санана ("Захиалга шалгах" хуудсанд холбоостой харагдана)
function rememberOrder(id: string) {
  try {
    const list: string[] = JSON.parse(localStorage.getItem("my_orders") || "[]");
    localStorage.setItem("my_orders", JSON.stringify([id, ...list.filter((x) => x !== id)].slice(0, 10)));
  } catch {}
}

const fmt = (n: number) => new Intl.NumberFormat("mn-MN").format(n) + "₮";

export default function OrderForm({
  productId,
  price,
  maxQty,
  stockLimited = false,
  available = null,
  promo,
  preorder,
  size,
  needSize = false,
}: {
  productId: string;
  /** Сонгосон размер (размертэй бүтээгдэхүүнд) */
  size?: string;
  needSize?: boolean;
  price: number;
  maxQty: number;
  /** Дээд тоо үлдэгдлээс шалтгаалж байгаа эсэх (мессежид) */
  stockLimited?: boolean;
  /** Одоо зарах боломжтой нөөц (null = хязгааргүй): бэлэг багтахгүй бол дараа хүргэнэ гэж тайлбарлана */
  available?: number | null;
  /** Нөөц дууссан үед урьдчилан захиалах горим */
  preorder?: { note: string };
  promo: Promo;
}) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  // Талбарт бичиж буй текстийг тусад нь хадгална (устгаад шинээр бичих боломжтой)
  const [text, setText] = useState("1");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [limitMsg, setLimitMsg] = useState(false);

  const setQ = (n: number) => {
    const v = Math.max(1, Math.min(maxQty, Number.isFinite(n) ? Math.floor(n) : 1));
    setQty(v);
    setText(String(v));
  };
  const onType = (v: string) => {
    const digits = v.replace(/\D/g, "").slice(0, 3);
    setText(digits);
    const n = parseInt(digits, 10);
    if (n >= 1) setQty(Math.min(maxQty, n));
  };
  // Размер солигдож дээд тоо багасвал тоо ширхэгийг тааруулна
  useEffect(() => {
    if (qty > maxQty) {
      setQty(Math.max(1, maxQty));
      setText(String(Math.max(1, maxQty)));
    }
    setLimitMsg(false);
  }, [maxQty]); // eslint-disable-line react-hooks/exhaustive-deps
  const free = freeUnits(qty, promo);
  const later = preorder ? 0 : deferredFree(qty, available, promo);
  const need = untilNextFree(qty, promo);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (needSize && !size) {
      setError("Размераа сонгоно уу");
      document.querySelector(".size-pick")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setLoading(true);
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: f.get("phone"),
          quantity: qty,
          preorder: !!preorder,
          productId,
          size: size || undefined,
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Алдаа гарлаа");
      rememberOrder(j.id);
      router.push(`/order/${j.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Алдаа гарлаа");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      {preorder && (
        <div className="preorder-box">
          <div className="preorder-title">⏳ Нөөц дууссан байна. Та хүлээх үү?</div>
          <p>
            Одоо урьдчилан захиалбал шинэ нөөц ирмэгц <b>хамгийн түрүүнд</b> танд хүргэнэ.
            {preorder.note && <> Ирэх хугацаа: <b>{preorder.note}</b>.</>}
          </p>
        </div>
      )}
      <label>
        Утасны дугаар
        <input name="phone" required inputMode="tel" autoComplete="tel" pattern="\+?[0-9\s\-]{8,15}" placeholder="99112233" />
      </label>
      <div className="field">
        <span className="field-label">Тоо ширхэг</span>
        <div className="qty">
          <button type="button" onClick={() => { setLimitMsg(false); setQ(qty - 1); }} disabled={qty <= 1} aria-label="Хасах">−</button>
          <input value={text} inputMode="numeric" pattern="[0-9]*" onChange={(e) => onType(e.target.value)}
            onBlur={() => setQ(parseInt(text, 10) || 1)} onFocus={(e) => e.target.select()} aria-label="Тоо ширхэг" />
          <button type="button" onClick={() => { if (qty >= maxQty) setLimitMsg(true); else { setLimitMsg(false); setQ(qty + 1); } }}
            className={qty >= maxQty ? "at-max" : undefined} aria-label="Нэмэх">+</button>
          {free > 0 && <span className="free-chip">🎁 +{free} үнэгүй</span>}
        </div>
        {later > 0 && (
          <div className="gift-later">
            <b>🎁 Бэлгийг нөөц ирэхэд хүргэнэ</b>
            <span>
              Одоо {available} ширхэг үлдсэн тул таны {qty} ширхэгийг одоо, {later === free ? "бэлгийг" : `бэлгийн ${later} ширхэгийг`} шинэ нөөц
              ирмэгц нэмж хүргэнэ. Бэлэг танд заавал очно.
            </span>
          </div>
        )}
        {limitMsg && (
          <p className="limit-msg">
            {stockLimited ? `Үлдэгдэл хүрэлцэхгүй: хамгийн ихдээ ${maxQty} ширхэг захиалах боломжтой.` : `Нэг захиалгад хамгийн ихдээ ${maxQty} ширхэг авах боломжтой.`}
          </p>
        )}
        {promoActive(promo) && need > 0 && qty + need <= maxQty && (
          <button type="button" className="promo-nudge" onClick={() => setQ(qty + need)}>
            🎁 Дахиад {need} нэмбэл <b>{promo.free} нь үнэгүй</b>
          </button>
        )}
      </div>
      <p className="hint">Хүргэлтийн хаягаа төлбөр амжилттай болсны дараа оруулна.</p>
      <div className="total">
        <span>
          Нийт дүн
          {free > 0 && (
            <small className="total-sub">
              Та {qty + free} ширхэг авна ({free} нь үнэгүй{later > 0 ? `, ${later} нь дараа` : ""})
            </small>
          )}
        </span>
        <b>{fmt(price * qty)}</b>
      </div>
      {error && <p className="error">{error}</p>}
      <button className="btn" disabled={loading}>
        {loading ? "Нэхэмжлэх үүсгэж байна…" : preorder ? "Урьдчилан захиалах ба төлөх" : "Захиалах ба төлөх"}
      </button>
    </form>
  );
}
