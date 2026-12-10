import { setFulfillment } from "@/app/admin/actions";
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

/** Хүргэх → Хүргэлтэнд гарсан → Хүргэсэн; алхам бүрийг буцааж болно */
export function FulfillButtons({ id, state, back }: { id: string; state: OrderState; back: string }) {
  if (state === "paid") return <Step id={id} step="ship" back={back} label="Хүргэлтэнд гаргах" />;
  if (state === "shipped")
    return (
      <div className="adm-row nowrap">
        <Step id={id} step="deliver" back={back} label="Хүргэсэн" />
        <Step id={id} step="undo" back={back} label="Буцаах" ghost />
      </div>
    );
  if (state === "delivered") return <Step id={id} step="undo" back={back} label="Буцаах" ghost />;
  return null;
}
