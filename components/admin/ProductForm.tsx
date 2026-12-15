"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { saveProduct } from "@/app/admin/actions";
import type { ProductRow } from "@/lib/product";
import { deleteProduct } from "@/app/admin/actions";
import { MediaManager } from "./MediaManager";
import { SizeEditor } from "./SizeEditor";

function SaveButton() {
  const { pending } = useFormStatus();
  return <button className="adm-btn" disabled={pending}>{pending ? "Хадгалж байна…" : "Хадгалах"}</button>;
}

export function ProductForm({
  product,
  stock,
  reserved,
  reservedBySize = {},
  blobEnabled,
}: {
  product: ProductRow;
  stock: number | null;
  reserved: number;
  reservedBySize?: Record<string, number>;
  blobEnabled: boolean;
}) {
  const [sizesOn, setSizesOn] = useState(product.sizes.length > 0);
  const [price, setPrice] = useState(String(product.price));
  const [promoOn, setPromoOn] = useState(product.promoBuy > 0 && product.promoFree > 0);
  const p = Number(price.replace(/[\s,]/g, ""));

  return (
    <form action={saveProduct} className="adm-form-grid">
      <input type="hidden" name="id" value={product.id} />

      <section className="adm-panel">
        <div className="adm-panel-head"><h2>Зураг ба бичлэг</h2></div>
        <MediaManager initial={product.media} blobEnabled={blobEnabled} />
      </section>

      <section className="adm-panel">
        <div className="adm-panel-head"><h2>Мэдээлэл</h2></div>
        <div className="adm-fields">
          <div className="adm-field">
            <span>Сайт дээр хаана харагдах вэ?</span>
            <div className="adm-place">
              <label>
                <input type="radio" name="placement" value="home" defaultChecked={product.placement === "home"} />
                <span><b>🏠 Нүүр хуудас</b><small>Сайт нээгдэхэд шууд гарна (нэг л бүтээгдэхүүн)</small></span>
              </label>
              <label>
                <input type="radio" name="placement" value="other" defaultChecked={product.placement !== "home"} />
                <span><b>🛍 Бусад бүтээгдэхүүн</b><small>&quot;Бусад бүтээгдэхүүн&quot; жагсаалтад</small></span>
              </label>
            </div>
          </div>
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
          <label className="adm-check">
            <input type="checkbox" name="sizesOn" checked={sizesOn} onChange={(e) => setSizesOn(e.target.checked)} />
            <span>Размертэй<small>Хувцас, гутал гэх мэт: размер бүр өөрийн үлдэгдэлтэй, худалдан авагч размер сонгоно</small></span>
          </label>
          {sizesOn && <SizeEditor sizes={product.sizes} sizeStock={product.sizeStock} reserved={reservedBySize} />}
          <div className="adm-stock" hidden={sizesOn}>
            <label className="adm-field">
              <span>Үлдэгдэл <small>(хоосон = хязгааргүй)</small></span>
              <input name="stock" defaultValue={stock ?? ""} inputMode="numeric" placeholder="Хязгааргүй" className="adm-input" />
              <input type="hidden" name="stockOrig" value={stock ?? ""} />
            </label>
            <p className="adm-muted small">
              Төлбөр төлөгдөх бүрт автоматаар хасагдана (урамшууллын үнэгүй ширхэг ч хасагдана).
              {reserved > 0 && (
                <b style={{ color: "#5b21b6", display: "block", marginTop: 4 }}>
                  ⏳ {reserved} ширхэг урьдчилсан захиалга / бэлэгт хүлээгдэж байна — шинэ нөөцөөс эхэлж тэдэнд хуваарилна.
                </b>
              )}
              {stock !== null && stock - reserved <= 0 && (
                <b style={{ color: "#b42318", display: "block", marginTop: 4 }}>
                  Сайт дээр дууссан{product.preorderEnabled ? " — урьдчилсан захиалга авч байна." : " — захиалга авахгүй."}
                </b>
              )}
            </p>
          </div>
          <div className="adm-promo">
            <label className="adm-check" style={{ alignSelf: "start" }}>
              <input type="checkbox" name="preorderEnabled" defaultChecked={product.preorderEnabled} />
              <span>Урьдчилсан захиалга<small>Нөөц дуусахад &quot;Та хүлээх үү?&quot; гэж захиалга авна</small></span>
            </label>
            <label className="adm-field">
              <span>Ирэх хугацаа <small>(сайт дээр харагдана)</small></span>
              <input name="preorderNote" defaultValue={product.preorderNote} maxLength={80} placeholder="жишээ нь 7–10 хоногт" className="adm-input" />
            </label>
          </div>
          <div className="adm-promo">
            <label className="adm-check" style={{ alignSelf: "start" }}>
              <input type="checkbox" name="promoOn" checked={promoOn} onChange={(e) => setPromoOn(e.target.checked)} />
              <span>Урамшуулал<small>Тодорхой тоо авбал үнэгүй нэмж өгнө</small></span>
            </label>
            {promoOn && (
              <div className="adm-promo-row">
                <input name="promoBuy" defaultValue={product.promoBuy || 2} inputMode="numeric" className="adm-input" aria-label="Авах тоо" />
                <span>авбал</span>
                <input name="promoFree" defaultValue={product.promoFree || 1} inputMode="numeric" className="adm-input" aria-label="Үнэгүй тоо" />
                <span>үнэгүй</span>
              </div>
            )}
          </div>
          <div className="adm-two">
            <label className="adm-field">
              <span>Нэг захиалгын дээд тоо <small>(төлбөртэй ширхэг)</small></span>
              <input name="maxQty" defaultValue={product.maxQty} inputMode="numeric" className="adm-input" />
              {promoOn && product.maxQty < (product.promoBuy || 2) && (
                <small style={{ color: "#b54708" }}>Урамшууллын тооноос бага тул сайт дээр {product.promoBuy || 2} хүртэл зөвшөөрнө.</small>
              )}
            </label>
            <label className="adm-check">
              <input type="checkbox" name="active" defaultChecked={product.active} />
              <span>Худалдаанд гаргах<small>Унтраавал сайт дээр захиалга авахгүй</small></span>
            </label>
          </div>
        </div>
        <div className="adm-form-foot">
          <SaveButton />
          <a href={product.placement === "home" ? "/" : `/p/${product.slug}`} target="_blank" className="adm-link">Сайт дээр харах →</a>
        </div>
        <div className="adm-danger">
          <button
            type="submit"
            formAction={deleteProduct}
            formNoValidate
            className="adm-btn-sm ghost danger"
            onClick={(e) => {
              if (!confirm(`"${product.name}" бүтээгдэхүүнийг устгах уу? Захиалгын түүх хадгалагдана.`)) e.preventDefault();
            }}
          >
            Бүтээгдэхүүнийг устгах
          </button>
        </div>
      </section>
    </form>
  );
}
