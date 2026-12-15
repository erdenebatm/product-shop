"use client";

import { useState } from "react";

type Row = { key: number; name: string; stock: string; orig: string };

const PRESETS: { label: string; sizes: string[] }[] = [
  { label: "S · M · L · XL", sizes: ["S", "M", "L", "XL"] },
  { label: "XS – XXL", sizes: ["XS", "S", "M", "L", "XL", "XXL"] },
  { label: "36 – 42", sizes: ["36", "37", "38", "39", "40", "41", "42"] },
  { label: "40 – 46", sizes: ["40", "41", "42", "43", "44", "45", "46"] },
];

let seq = 1;

/** Размер ба размер бүрийн үлдэгдэл. Хадгалахад sizeName / sizeStock / sizeStockOrig нэрээр илгээнэ. */
export function SizeEditor({
  sizes,
  sizeStock,
  reserved,
  onChange,
}: {
  sizes: string[];
  sizeStock: Record<string, number | null>;
  reserved: Record<string, number>;
  onChange?: (count: number) => void;
}) {
  const [rows, setRows] = useState<Row[]>(() =>
    sizes.map((name) => {
      const v = sizeStock[name];
      const s = typeof v === "number" ? String(v) : "";
      return { key: seq++, name, stock: s, orig: s };
    })
  );

  const update = (next: Row[]) => {
    setRows(next);
    onChange?.(next.length);
  };
  const add = (name = "") => update([...rows, { key: seq++, name, stock: "", orig: "" }]);
  const addPreset = (list: string[]) => {
    const have = new Set(rows.map((r) => r.name.toLowerCase()));
    update([...rows, ...list.filter((n) => !have.has(n.toLowerCase())).map((name) => ({ key: seq++, name, stock: "", orig: "" }))]);
  };
  const set = (key: number, patch: Partial<Row>) => update(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const remove = (key: number) => update(rows.filter((r) => r.key !== key));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const n = [...rows];
    [n[i], n[j]] = [n[j], n[i]];
    update(n);
  };

  return (
    <div className="adm-sizes">
      {rows.length > 0 && (
        <div className="adm-size-head">
          <span>Размер</span>
          <span>Үлдэгдэл</span>
          <span />
        </div>
      )}
      {rows.map((r, i) => {
        const res = reserved[r.name] ?? 0;
        return (
          <div className="adm-size-row" key={r.key}>
            <input name="sizeName" value={r.name} onChange={(e) => set(r.key, { name: e.target.value })} maxLength={20}
              placeholder="жишээ нь M" className="adm-input" aria-label="Размер" />
            <div>
              <input name="sizeStock" value={r.stock} onChange={(e) => set(r.key, { stock: e.target.value })} inputMode="numeric"
                placeholder="∞" className="adm-input" aria-label="Үлдэгдэл" />
              <input type="hidden" name="sizeStockOrig" value={r.orig} />
              {res > 0 && <small className="adm-size-res">⏳ {res} хүлээгдэж буй</small>}
            </div>
            <div className="adm-size-act">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Дээш">↑</button>
              <button type="button" onClick={() => remove(r.key)} className="del" aria-label="Устгах">✕</button>
            </div>
          </div>
        );
      })}
      <div className="adm-size-add">
        <button type="button" className="adm-btn-sm ghost" onClick={() => add()}>+ Размер нэмэх</button>
        {PRESETS.map((p) => (
          <button type="button" key={p.label} className="adm-chip" onClick={() => addPreset(p.sizes)}>{p.label}</button>
        ))}
      </div>
      <p className="adm-muted small" style={{ margin: 0 }}>Үлдэгдлийг хоосон орхивол тэр размер хязгааргүй. 0 бол дууссан.</p>
    </div>
  );
}
