"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const fmt = (n: number) => new Intl.NumberFormat("mn-MN").format(n) + "₮";

export default function OrderForm({
  price,
  maxQty,
}: {
  price: number;
  maxQty: number;
}) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const setQ = (n: number) => setQty(Math.max(1, Math.min(maxQty, n || 1)));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: f.get("phone"),
          address: f.get("address"),
          quantity: qty,
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Алдаа гарлаа");
      router.push(`/order/${j.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Алдаа гарлаа");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <label>
        Утасны дугаар
        <input name="phone" required inputMode="tel" autoComplete="tel" pattern="\+?[0-9\s\-]{8,15}" placeholder="99112233" />
      </label>
      <label>
        Хүргүүлэх хаяг
        <textarea name="address" rows={3} required maxLength={500} autoComplete="street-address" placeholder="Дүүрэг, хороо, байр, орц, давхар, тоот" />
      </label>
      <label>
        Тоо ширхэг
        <div className="qty">
          <button type="button" onClick={() => setQ(qty - 1)} aria-label="Хасах">−</button>
          <input value={qty} inputMode="numeric" onChange={(e) => setQ(parseInt(e.target.value, 10))} aria-label="Тоо ширхэг" />
          <button type="button" onClick={() => setQ(qty + 1)} aria-label="Нэмэх">+</button>
        </div>
      </label>
      <div className="total">
        <span>Нийт дүн</span>
        <b>{fmt(price * qty)}</b>
      </div>
      {error && <p className="error">{error}</p>}
      <button className="btn" disabled={loading}>
        {loading ? "Нэхэмжлэх үүсгэж байна…" : "Захиалах ба төлөх"}
      </button>
    </form>
  );
}
