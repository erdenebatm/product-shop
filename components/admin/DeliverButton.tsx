import { setDelivered } from "@/app/admin/actions";

export function DeliverButton({ id, delivered, back }: { id: string; delivered: boolean; back: string }) {
  return (
    <form action={setDelivered}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="on" value={delivered ? "0" : "1"} />
      <input type="hidden" name="back" value={back} />
      <button className={delivered ? "adm-btn-sm ghost" : "adm-btn-sm"}>{delivered ? "Буцаах" : "Хүргэсэн"}</button>
    </form>
  );
}
