"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { customerLabel, type OrderState } from "@/lib/fulfillment";

type Row = {
  id: string; no: string; createdAt: string; product: string | null; quantity: number; free: number; size: string | null;
  amount: number; state: OrderState; hasAddress: boolean; preorder: boolean; giftLater: number; giftSent: boolean;
  paidAt: string | null; shippedAt: string | null; deliveredAt: string | null;
};

const fmt = (n: number) => new Intl.NumberFormat("mn-MN").format(n) + "₮";
// Браузерын хэлнээс үл хамааран "12/10 23:45" (Улаанбаатарын цагаар)
const dt = (s: string | null) => {
  if (!s) return "";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Ulaanbaatar", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(s)).map((x) => [x.type, x.value])
  );
  return `${p.month}/${p.day} ${p.hour}:${p.minute}`;
};

function Timeline({ o }: { o: Row }) {
  if (o.state === "pending" || o.state === "cancelled") return null;
  const steps = [
    { label: o.preorder ? "Урьдчилан захиалсан" : "Төлбөр төлөгдсөн", at: o.paidAt, done: true },
    { label: "Хүргэлтэнд гарсан", at: o.shippedAt, done: !!o.shippedAt || !!o.deliveredAt },
    { label: "Хүргэгдсэн", at: o.deliveredAt, done: !!o.deliveredAt },
  ];
  const current = steps.filter((s) => s.done).length - 1;
  return (
    <ol className="tl">
      {steps.map((s, k) => (
        <li key={s.label} className={`${s.done ? "done" : ""}${k === current && o.state !== "delivered" ? " now" : ""}`}>
          <span className="tl-dot" aria-hidden="true" />
          <span className="tl-label">{s.label}</span>
          <span className="tl-at">{s.done ? dt(s.at) : k === current + 1 ? (o.preorder ? "Нөөц ирмэгц" : "Удахгүй") : ""}</span>
        </li>
      ))}
    </ol>
  );
}

function OrderCard({ o, contactPhone, link }: { o: Row; contactPhone: string; link?: boolean }) {
  const needAddr = o.state === "paid" && !o.hasAddress;
  return (
    <article className={`tcard ${o.state} fade-in`}>
      <header className="tcard-head">
        <div>
          <div className="tcard-no">№ {o.no}</div>
          <div className="tcard-date">{dt(o.createdAt)}</div>
        </div>
        <span className={`pill ${o.state}`}>{needAddr ? "Хаягаа оруулна уу" : customerLabel(o.state, o.preorder)}</span>
      </header>
      <div className="tcard-prod">
        <span>
          {o.product}{o.size ? ` · ${o.size}` : ""} × {o.quantity}
          {o.free > 0 && <span className="tcard-free">+{o.free} үнэгүй</span>}
        </span>
        <b>{fmt(o.amount)}</b>
      </div>
      <Timeline o={o} />
      {o.giftLater > 0 && o.state !== "pending" && (
        <p className={`tcard-gift${o.giftSent ? " sent" : ""}`}>
          {o.giftSent ? `🎁 Бэлэг (${o.giftLater} ширхэг) хүргэгдсэн` : `🎁 Бэлэг (${o.giftLater} ширхэг) шинэ нөөц ирэхэд хүргэгдэнэ`}
        </p>
      )}
      {o.state === "pending" && <p className="tcard-note">Төлбөр хийгдээгүй байна.</p>}
      {needAddr &&
        (link ? (
          <Link href={`/order/${o.id}`} className="btn tcard-btn">Хүргэлтийн хаягаа оруулах</Link>
        ) : (
          <p className="warn-note">
            Хүргэлтийн хаяг ирээгүй байна. Захиалга өгсөн утсан дээрээ хаягаа оруулна уу
            {contactPhone ? `, эсвэл ${contactPhone} дугаарт холбогдоно уу` : ""}.
          </p>
        ))}
      {link && !needAddr && o.state !== "pending" && (
        <Link href={`/order/${o.id}`} className="tcard-link">Дэлгэрэнгүй →</Link>
      )}
      {link && o.state === "pending" && (
        <Link href={`/order/${o.id}`} className="btn tcard-btn">Төлбөрөө төлөх</Link>
      )}
    </article>
  );
}

function Skeleton() {
  return (
    <div className="tcard sk">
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
  const resultsRef = useRef<HTMLDivElement>(null);

  const search = useCallback(async (p: string, scroll = false) => {
    const id = ++reqId.current;
    setLoading(true);
    setError("");
    try {
      const r = await fetch(`/api/track?phone=${encodeURIComponent(p)}`, { cache: "no-store" });
      const j = await r.json();
      if (id !== reqId.current) return;
      if (!r.ok) throw new Error(j.error || "Алдаа гарлаа");
      setRows(j.orders);
      history.replaceState(null, "", `/track?phone=${encodeURIComponent(p)}`);
      if (scroll) setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e) {
      if (id === reqId.current) { setError(e instanceof Error ? e.message : "Алдаа гарлаа"); setRows(null); }
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const p = new URLSearchParams(location.search).get("phone");
    if (p) { setPhone(p); search(p); }
    let ids: string[] = [];
    try { ids = JSON.parse(localStorage.getItem("my_orders") || "[]"); } catch {}
    if (ids.length) {
      fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) })
        .then((r) => r.json()).then((j) => setMine(j.orders || [])).catch(() => {});
    }
  }, [search]);

  return (
    <>
      <section className="track-hero">
        <h1>Захиалга шалгах</h1>
        <p>Захиалга өгөхдөө оруулсан утасны дугаараа бичнэ үү.</p>
        <form
          className="track-search"
          onSubmit={(e) => {
            e.preventDefault();
            (document.activeElement as HTMLElement | null)?.blur(); // утасны гарыг хаана
            if (phone.trim()) search(phone.trim(), true);
          }}
        >
          <input value={phone} onChange={(e) => setPhone(e.target.value)} required type="tel" inputMode="tel"
            autoComplete="tel" placeholder="Утасны дугаар" aria-label="Утасны дугаар" enterKeyHint="search" />
          <button className="btn" disabled={loading}>
            {loading ? <span className="spin" aria-label="Шалгаж байна" /> : "Шалгах"}
          </button>
        </form>
        {error && <p className="error" style={{ marginTop: 10 }}>{error}</p>}
      </section>

      {mine.length > 0 && !rows && (
        <section className="track-sec">
          <h2>Таны захиалгууд</h2>
          <div className="track-list">
            {mine.map((o) => <OrderCard key={o.id} o={o} contactPhone={contactPhone} link />)}
          </div>
        </section>
      )}

      {(loading || rows) && (
        <section className="track-sec" ref={resultsRef} aria-live="polite">
          {rows && <h2>{rows.length ? `${rows.length} захиалга олдлоо` : "Захиалга олдсонгүй"}</h2>}
          <div className="track-list">
            {loading && !rows ? (
              <><Skeleton /><Skeleton /></>
            ) : rows && rows.length === 0 ? (
              <div className="tcard fade-in"><p className="muted" style={{ margin: 0 }}>Энэ дугаараар захиалга олдсонгүй. Дугаараа шалгаад дахин оролдоно уу.</p></div>
            ) : (
              rows?.map((o) => {
                const own = mine.find((m) => m.no === o.no);
                return <OrderCard key={o.no} o={own ? { ...o, id: own.id } : o} contactPhone={contactPhone} link={!!own} />;
              })
            )}
          </div>
        </section>
      )}

      {contactPhone && (
        <section className="track-help">
          <div>
            <b>Асуух зүйл байна уу?</b>
            <span>Бидэнтэй утсаар холбогдоорой</span>
          </div>
          <a href={`tel:${contactPhone}`} className="btn ghost">📞 {contactPhone}</a>
        </section>
      )}
    </>
  );
}
