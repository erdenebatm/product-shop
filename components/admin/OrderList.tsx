import type { Order } from "@/lib/db";
import { formatMNT } from "@/lib/config";
import { orderState } from "@/lib/fulfillment";
import { NoAddress, StatusBadge, dt } from "./ui";
import { FulfillButtons, GiftButton } from "./FulfillButtons";

const Qty = ({ o }: { o: Order }) => (
  <>
    {o.quantity} ш{o.free_qty > 0 && <span className="adm-free">+{o.free_qty}</span>}
  </>
);

const giftPending = (o: Order) => o.status === "paid" && o.free_later > 0 && !o.gift_sent_at;

/** Нөөц ирэхэд хүргэх бэлгийн тэмдэг */
const GiftTag = ({ o }: { o: Order }) =>
  o.free_later > 0 && o.status === "paid" ? (
    <span className={`adm-badge ${o.gift_sent_at ? "delivered" : "gift"}`}>
      {o.gift_sent_at ? `🎁 Бэлэг ${o.free_later} хүргэсэн` : `🎁 Бэлэг ${o.free_later} · нөөц ирэхэд`}
    </span>
  ) : null;

/** Компьютер дээр хүснэгт, утсан дээр карт */
export function OrderList({ rows, back, showActions = true }: { rows: Order[]; back: string; showActions?: boolean }) {
  return (
    <>
      <div className="adm-table-wrap only-desktop">
        <table className="adm-table">
          <thead>
            <tr><th>Огноо</th><th>№</th><th>Утас</th><th>Хаяг</th><th>Бүтээгдэхүүн</th><th>Дүн</th><th>Төлөв</th>{showActions && <th></th>}</tr>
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
                  <td>
                    <div className="adm-pname">{o.product_name}{o.size && <span className="adm-size">{o.size}</span>}</div>
                    <span className="nowrap"><Qty o={o} /></span>
                    {o.free_later > 0 && o.status === "paid" && <div style={{ marginTop: 4 }}><GiftTag o={o} /></div>}
                  </td>
                  <td className="nowrap adm-strong">{formatMNT(o.amount)}</td>
                  <td>{o.is_preorder && st === "paid" ? <span className="adm-badge pre">⏳ Урьдчилсан</span> : <StatusBadge state={st} />}</td>
                  {showActions && (
                    <td>
                      <div className="adm-actions-col">
                        <FulfillButtons id={o.id} state={st} back={back} />
                        {o.free_later > 0 && o.status === "paid" && <GiftButton id={o.id} sent={!!o.gift_sent_at} back={back} />}
                      </div>
                    </td>
                  )}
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
                <span><span className="adm-pname">{o.product_name}</span>{o.size && <span className="adm-size">{o.size}</span>} · <Qty o={o} /></span>
                <b>{formatMNT(o.amount)}</b>
              </div>
              <GiftTag o={o} />
              {showActions && <FulfillButtons id={o.id} state={st} back={back} block />}
              {showActions && giftPending(o) && <GiftButton id={o.id} sent={false} back={back} block />}
            </article>
          );
        })}
      </div>
    </>
  );
}
