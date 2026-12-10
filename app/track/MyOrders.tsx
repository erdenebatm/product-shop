"use client";

import { useEffect, useState } from "react";
import { CUSTOMER_LABEL, type OrderState } from "@/lib/fulfillment";

type Row = { id: string; state: OrderState; hasAddress: boolean };

/** Энэ төхөөрөмж дээр хийсэн захиалгууд — өөрийн захиалга руу холбоосоор орж хаягаа оруулж болно */
export default function MyOrders() {
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    let ids: string[] = [];
    try {
      ids = JSON.parse(localStorage.getItem("my_orders") || "[]");
    } catch {}
    if (!ids.length) return;
    Promise.all(
      ids.slice(0, 10).map(async (id) => {
        const r = await fetch(`/api/orders/${id}`, { cache: "no-store" }).catch(() => null);
        if (!r || !r.ok) return null;
        const j = await r.json();
        return { id, state: j.state as OrderState, hasAddress: !!j.hasAddress };
      })
    ).then((list) => setRows(list.filter((x): x is Row => !!x && x.state !== "cancelled")));
  }, []);

  if (!rows.length) return null;
  return (
    <section className="card" style={{ marginTop: 16 }}>
      <h2 style={{ marginTop: 0, fontSize: 18 }}>Энэ утсан дээр хийсэн захиалгууд</h2>
      <div className="my-orders">
        {rows.map((r) => (
          <a key={r.id} href={`/order/${r.id}`} className="my-order">
            <b>№ {r.id.slice(0, 8).toUpperCase()}</b>
            <span className={`pill ${r.state}`}>{r.state === "paid" && !r.hasAddress ? "Хаягаа оруулна уу" : CUSTOMER_LABEL[r.state]}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
