import { setFulfillment, setGift } from "@/app/admin/actions";
import type { OrderState } from "@/lib/fulfillment";

function Step({ id, step, back, label, ghost }: { id: string; step: string; back: string; label: string; ghost?: boolean }) {
  return (
    <form action={setFulfillment}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="step" value={step} />
      <input type="hidden" name="back" value={back} />
      <button className={ghost ? "adm-btn-sm ghost" : "adm-btn-sm"}>{label}</button>
    </form>
  );
}

/** Хүргэх → Хүргэлтэнд гарсан → Хүргэсэн; алхам бүрийг буцааж болно. block = утсан дээр бүтэн өргөнтэй */
export function FulfillButtons({ id, state, back, block }: { id: string; state: OrderState; back: string; block?: boolean }) {
  const cls = block ? "adm-actions block" : "adm-actions";
  if (state === "paid") return <div className={cls}><Step id={id} step="ship" back={back} label="🚚 Хүргэлтэнд гаргах" /></div>;
  if (state === "shipped")
    return (
      <div className={cls}>
        <Step id={id} step="deliver" back={back} label="✓ Хүргэсэн" />
        <Step id={id} step="undo" back={back} label="Буцаах" ghost />
      </div>
    );
  if (state === "delivered") return <div className={cls}><Step id={id} step="undo" back={back} label="Буцаах" ghost /></div>;
  return null;
}

/** Нөөц ирэхэд хүргэх бэлгийн товч */
export function GiftButton({ id, sent, back, block }: { id: string; sent: boolean; back: string; block?: boolean }) {
  return (
    <div className={block ? "adm-actions block" : "adm-actions"}>
      <form action={setGift}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="on" value={sent ? "0" : "1"} />
        <input type="hidden" name="back" value={back} />
        <button className={sent ? "adm-btn-sm ghost" : "adm-btn-sm gift"}>{sent ? "Бэлэг буцаах" : "🎁 Бэлэг хүргэсэн"}</button>
      </form>
    </div>
  );
}
