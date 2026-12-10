"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { saveProduct } from "@/app/admin/actions";
import type { Product } from "@/lib/product";
import { Icon } from "./Icon";

function SaveButton() {
  const { pending } = useFormStatus();
  return <button className="adm-btn" disabled={pending}>{pending ? "Хадгалж байна…" : "Хадгалах"}</button>;
}

// Утасны том зургийг браузер дээр нь 1400px болгож жижигрүүлээд JPEG болгоно (хурдан ачаалагдана)
async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => bad(new Error("Зураг уншиж чадсангүй"));
      i.src = url;
    });
    const max = 1400;
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("Хөрвүүлж чадсангүй"))), "image/jpeg", 0.85));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ProductForm({ product, imageSrc }: { product: Product; imageSrc: string }) {
  const [imageId, setImageId] = useState(product.imageId || "");
  const [preview, setPreview] = useState(imageSrc);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");
  const [price, setPrice] = useState(String(product.price));
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    setUploading(true);
    try {
      const blob = await shrink(file);
      const res = await fetch("/api/admin/image", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: blob });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Зураг хадгалж чадсангүй");
      setImageId(j.id);
      setPreview(URL.createObjectURL(blob));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Алдаа гарлаа");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const p = Number(price.replace(/[\s,]/g, ""));

  return (
    <form action={saveProduct} className="adm-form-grid">
      <input type="hidden" name="imageId" value={imageId} />

      <section className="adm-panel">
        <div className="adm-panel-head"><h2>Зураг</h2></div>
        <div className="adm-img-box">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="" />
          {uploading && <div className="adm-img-loading">Оруулж байна…</div>}
        </div>
        <div className="adm-row" style={{ marginTop: 12 }}>
          <label className="adm-btn ghost" style={{ cursor: "pointer" }}>
            <Icon name="upload" size={16} /> Зураг сонгох
            <input ref={fileRef} type="file" accept="image/*" onChange={onFile} hidden />
          </label>
          {imageId && (
            <button type="button" className="adm-btn ghost" onClick={() => { setImageId(""); setPreview("/product.svg"); }}>
              Устгах
            </button>
          )}
        </div>
        {err && <p className="adm-flash err" style={{ marginTop: 10 }}>{err}</p>}
        <p className="adm-muted small">Утаснаасаа зураг сонгоход автоматаар жижигрүүлж оруулна. Дөрвөлжин (1:1) зураг хамгийн гоё харагдана.</p>
      </section>

      <section className="adm-panel">
        <div className="adm-panel-head"><h2>Мэдээлэл</h2></div>
        <div className="adm-fields">
          <label className="adm-field">
            <span>Нэр</span>
            <input name="name" defaultValue={product.name} required maxLength={120} className="adm-input" />
          </label>
          <label className="adm-field">
            <span>Богино тайлбар <small>(нэрийн доор)</small></span>
            <input name="tagline" defaultValue={product.tagline} maxLength={200} className="adm-input" />
          </label>
          <div className="adm-two">
            <label className="adm-field">
              <span>Үнэ ₮</span>
              <input name="price" value={price} onChange={(e) => setPrice(e.target.value)} required inputMode="numeric" className="adm-input" />
              {Number.isFinite(p) && p > 0 && <small className="adm-muted">{new Intl.NumberFormat("mn-MN").format(p)}₮</small>}
            </label>
            <label className="adm-field">
              <span>Хуучин үнэ ₮ <small>(хямдрал)</small></span>
              <input name="oldPrice" defaultValue={product.oldPrice ?? ""} inputMode="numeric" placeholder="Хоосон" className="adm-input" />
            </label>
          </div>
          <label className="adm-field">
            <span>Дэлгэрэнгүй тайлбар</span>
            <textarea name="description" defaultValue={product.description} rows={6} maxLength={5000} className="adm-input" />
          </label>
          <label className="adm-field">
            <span>Давуу талууд <small>(мөр бүрт нэг)</small></span>
            <textarea name="features" defaultValue={product.features.join("\n")} rows={4} className="adm-input" />
          </label>
          <div className="adm-two">
            <label className="adm-field">
              <span>Нэг захиалгын дээд тоо</span>
              <input name="maxQty" defaultValue={product.maxQty} inputMode="numeric" className="adm-input" />
            </label>
            <label className="adm-check">
              <input type="checkbox" name="active" defaultChecked={product.active} />
              <span>Худалдаанд гаргах<small>Унтраавал сайт дээр захиалга авахгүй</small></span>
            </label>
          </div>
        </div>
        <div className="adm-form-foot">
          <SaveButton />
          <a href="/" target="_blank" className="adm-link">Сайт дээр харах →</a>
        </div>
      </section>
    </form>
  );
}
