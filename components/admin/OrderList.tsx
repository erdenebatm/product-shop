import type { Order } from "@/lib/db";
import { formatMNT } from "@/lib/config";
import { orderState } from "@/lib/fulfillment";
import { NoAddress, StatusBadge, dt } from "./ui";
import { FulfillButtons } from "./FulfillButtons";

const Qty = ({ o }: { o: Order }) => (
  <>
    {o.quantity} ш{o.free_qty > 0 && <span className="adm-free">+{o.free_qty}</span>}
  </>
);

/** Компьютер дээр хүснэгт, утсан дээр карт */
export function OrderList({ rows, back, showActions = true }: { rows: Order[]; back: string; showActions?: boolean }) {
  return (
    <>
      <div className="adm-table-wrap only-desktop">
        <table className="adm-table">
          <thead>
            <tr><th>Огноо</th><th>№</th><th>Утас</th><th>Хаяг</th><th>Тоо</th><th>Дүн</th><th>Төлөв</th>{showActions && <th></th>}</tr>
          </thead>
          <tbody>
            {rows.map((o) => {
              const st = orderState(o);
              return (
                <tr key={o.id}>
                  <td className="nowrap">{dt(o.paid_at || o.created_at)}</td>
                  <td className="mono">{o.id.slice(0, 8).toUpperCase()}</td>
                  <td className="nowrap"><a href={`tel:${o.phone}`} className="adm-strong">{o.phone}</a></td>
                  <td className="addr">{o.address || (st !== "pending" ? <NoAddress /> : <span className="adm-muted">—</span>)}</td>
                  <td className="nowrap"><Qty o={o} /></td>
                  <td className="nowrap adm-strong">{formatMNT(o.amount)}</td>
                  <td>{o.is_preorder && st === "paid" ? <span className="adm-badge pre">⏳ Урьдчилсан</span> : <StatusBadge state={st} />}</td>
                  {showActions && <td><FulfillButtons id={o.id} state={st} back={back} /></td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="adm-cardlist only-mobile">
        {rows.map((o) => {
          const st = orderState(o);
          return (
            <article className={`adm-ocard ${st}${o.is_preorder && st === "paid" ? " pre-order" : ""}`} key={o.id}>
              <div className="adm-ocard-top">
                <span className="mono">№ {o.id.slice(0, 8).toUpperCase()}</span>
                <span className="adm-muted small">{dt(o.paid_at || o.created_at)}</span>
                {o.is_preorder && st === "paid" ? <span className="adm-badge pre" style={{ marginLeft: "auto" }}>⏳ Урьдчилсан</span> : <StatusBadge state={st} />}
              </div>
              <a href={`tel:${o.phone}`} className="adm-ocard-phone">📞 {o.phone}</a>
              <div className="adm-ocard-addr">
                {o.address ? <>📍 {o.address}</> : st !== "pending" ? <NoAddress /> : <span className="adm-muted small">Төлбөр хийгдээгүй</span>}
              </div>
              <div className="adm-ocard-meta">
                <span><Qty o={o} /></span>
                <b>{formatMNT(o.amount)}</b>
              </div>
              {showActions && <FulfillButtons id={o.id} state={st} back={back} block />}
            </article>
          );
        })}
      </div>
    </>
  );
}
