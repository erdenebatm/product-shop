"use client";

import { useState } from "react";
import OrderForm from "./OrderForm";
import { maxPaidForStock, type Promo } from "@/lib/promo";

type SizeOpt = { name: string; available: number | null };

/** Размертэй бүтээгдэхүүн: размер сонгоод, тухайн размерын үлдэгдлээр захиална */
export default function SizedOrderForm({
  productId,
  price,
  baseMax,
  promo,
  preorderEnabled,
  preorderNote,
  sizes,
}: {
  productId: string;
  price: number;
  baseMax: number;
  promo: Promo;
  preorderEnabled: boolean;
  preorderNote: string;
  sizes: SizeOpt[];
}) {
  // Ганцхан размертэй бол автоматаар сонгоно
  const [size, setSize] = useState(sizes.length === 1 ? sizes[0].name : "");
  const sel = sizes.find((s) => s.name === size);
  const avail = sel ? sel.available : null;
  const maxQty = sel ? maxPaidForStock(baseMax, avail) : baseMax;
  const soldOut = !!sel && avail !== null && maxQty < 1;
  const preorder = soldOut && preorderEnabled;

  return (
    <>
      <div className="size-pick" role="radiogroup" aria-label="Размер">
        <div className="size-pick-head">
          <span>Размер</span>
          {!size && <small>Сонгоно уу</small>}
        </div>
        <div className="size-chips">
          {sizes.map((s) => {
            const out = s.available !== null && s.available < 1;
            const low = s.available !== null && s.available > 0 && s.available <= 3;
            const disabled = out && !preorderEnabled;
            return (
              <button
                key={s.name}
                type="button"
                role="radio"
                aria-checked={size === s.name}
                disabled={disabled}
                className={`size-chip${size === s.name ? " on" : ""}${out ? " out" : ""}`}
                onClick={() => setSize(s.name)}
              >
                <b>{s.name}</b>
                {out ? <small>{preorderEnabled ? "урьдчилан" : "дууссан"}</small> : low ? <small>{s.available} үлдсэн</small> : null}
              </button>
            );
          })}
        </div>
      </div>
      {soldOut && !preorderEnabled ? (
        <p className="soldout">Энэ размер дууссан байна. Өөр размер сонгоно уу.</p>
      ) : (
        <OrderForm
          productId={productId}
          price={price}
          maxQty={preorder ? baseMax : Math.max(1, maxQty)}
          stockLimited={!preorder && maxQty < baseMax}
          available={preorder ? null : avail}
          promo={promo}
          preorder={preorder ? { note: preorderNote } : undefined}
          size={size}
          needSize
        />
      )}
    </>
  );
}
