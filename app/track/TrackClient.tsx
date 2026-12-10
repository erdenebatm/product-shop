"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CUSTOMER_LABEL, STEPS, stepIndex, type OrderState } from "@/lib/fulfillment";

type Row = {
  id: string; no: string; createdAt: string; product: string | null;
  quantity: number; free: number; amount: number; state: OrderState; hasAddress: boolean;
};

const fmt = (n: number) => new Intl.NumberFormat("mn-MN").format(n) + "₮";
// Браузерын хэлнээс үл хамааран "12/10 23:45" (Улаанбаатарын цагаар)
const dt = (s: string) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Ulaanbaatar", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(s)).map((x) => [x.type, x.value])
  );
  return `${p.month}/${p.day} ${p.hour}:${p.minute}`;
};

function Steps({ state }: { state: OrderState }) {
  const si = stepIndex(state);
  if (si < 0) return null;
  return (
    <ol className="steps">
      {STEPS.map((s, k) => <li key={s.key} className={k <= si ? "done" : undefined}>{s.label}</li>)}
    </ol>
  );
}

function Skeleton() {
  return (
    <div className="card track-item sk">
      <div className="sk-line w40" /><div className="sk-line w70" /><div className="sk-bar" />
    </div>
  );
}

export default function TrackClient({ contactPhone }: { contactPhone: string }) {
  const [phone, setPhone] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mine, setMine] = useState<Row[]>([]);
  const reqId = useRef(0);

  const search = useCallback(async (p: string) => {
    const id = ++reqId.current;
    setLoading(true);
    setError("");
    try {
      const r = await fetch(`/api/track?phone=${encodeURIComponent(p)}`, { cache: "no-store" });
      const j = await r.json();
      if (id !== reqId.current) return; // хуучин хариуг үл тооно
      if (!r.ok) throw new Error(j.error || "Алдаа гарлаа");
      setRows(j.orders);
      history.replaceState(null, "", `/track?phone=${encodeURIComponent(p)}`);
    } catch (e) {
      if (id === reqId.current) { setError(e instanceof Error ? e.message : "Алдаа гарлаа"); setRows(null); }
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    // ?phone=... байвал (буцах, refresh) шууд хайна
    const p = new URLSearchParams(location.search).get("phone");
    if (p) { setPhone(p); search(p); }
    // Энэ төхөөрөмж дээр хийсэн захиалгууд — нэг хүсэлтээр
    let ids: string[] = [];
    try { ids = JSON.parse(localStorage.getItem("my_orders") || "[]"); } catch {}
    if (ids.length) {
      fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) })
        .then((r) => r.json()).then((j) => setMine(j.orders || [])).catch(() => {});
    }
  }, [search]);

  return (
    <>
      <section className="card">
        <h1 style={{ fontSize: 26 }}>Захиалга шалгах</h1>
        <p className="muted" style={{ marginTop: 0 }}>Захиалга өгөхдөө оруулсан утасны дугаараа бичнэ үү.</p>
        <form className="track-form" onSubmit={(e) => { e.preventDefault(); if (phone.trim()) search(phone.trim()); }}>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel" autoComplete="tel"
            placeholder="99112233" aria-label="Утасны дугаар" />
          <button className="btn" disabled={loading}>{loading ? <span className="spin" aria-label="Шалгаж байна" /> : "Шалгах"}</button>
        </form>
        {error && <p className="error">{error}</p>}
      </section>

      {(loading || rows) && (
        <section className="track-list" aria-live="polite">
          {loading && !rows ? (
            <><Skeleton /><Skeleton /></>
          ) : rows && rows.length === 0 ? (
            <div className="card fade-in"><p className="muted" style={{ margin: 0 }}>Энэ дугаараар захиалга олдсонгүй.</p></div>
          ) : (
            rows?.map((o, k) => (
              <div className={`card track-item fade-in${loading ? " dim" : ""}`} key={o.id} style={{ animationDelay: `${k * 40}ms` }}>
                <div className="track-head">
                  <div>
                    <b>№ {o.no}</b>
                    <div className="muted">{dt(o.createdAt)} · {o.product} × {o.quantity}{o.free > 0 ? ` (+${o.free} үнэгүй)` : ""} · {fmt(o.amount)}</div>
                  </div>
                  <span className={`pill ${o.state}`}>{CUSTOMER_LABEL[o.state]}</span>
                </div>
                <Steps state={o.state} />
                {o.state === "paid" && !o.hasAddress && (
                  <p className="warn-note">
                    Хүргэлтийн хаяг ирээгүй байна. Захиалга өгсөн утсан дээрээ төлбөрийн хуудсаа нээж хаягаа оруулна уу
                    {contactPhone ? `, эсвэл ${contactPhone} дугаарт холбогдоно уу` : ""}.
                  </p>
                )}
              </div>
            ))
          )}
        </section>
      )}

      {mine.length > 0 && (
        <section className="card fade-in" style={{ marginTop: 16 }}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Энэ утсан дээр хийсэн захиалгууд</h2>
          <div className="my-orders">
            {mine.map((r) => (
              <Link key={r.id} href={`/order/${r.id}`} className="my-order">
                <b>№ {r.no}</b>
                <span className={`pill ${r.state}`}>{r.state === "paid" && !r.hasAddress ? "Хаягаа оруулна уу" : CUSTOMER_LABEL[r.state]}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
