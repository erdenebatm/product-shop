"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AddressForm({ id, initial = "" }: { id: string; initial?: string }) {
  const router = useRouter();
  const [address, setAddress] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const r = await fetch(`/api/orders/${id}/address`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Алдаа гарлаа");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Алдаа гарлаа");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="addr-form">
      <label>
        Хүргүүлэх хаяг
        <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={3} required minLength={5} maxLength={500}
          autoComplete="street-address" placeholder="Дүүрэг, хороо, байр, орц, давхар, тоот" autoFocus />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn" disabled={saving}>{saving ? "Хадгалж байна…" : "Хаягаа илгээх"}</button>
    </form>
  );
}
