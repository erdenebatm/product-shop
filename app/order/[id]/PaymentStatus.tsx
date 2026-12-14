"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AddressForm from "./AddressForm";

type Props = {
  id: string;
  initialStatus: string;
  mock: boolean;
  qrSrc: string | null;
  payUrl: string | null;
  deeplinks: { name: string; logo?: string; link: string }[];
  hasAddress: boolean;
  stateLabel: string;
  preorder?: boolean;
  children: React.ReactNode;
};

export default function PaymentStatus({ id, initialStatus, mock, qrSrc, payUrl, deeplinks, hasAddress, stateLabel, preorder, children }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);

  // Төлбөр төлөгдмөгц серверээс шинэ мэдээлэл (хураангуй) татна
  useEffect(() => {
    if (status === "paid" && initialStatus !== "paid") router.refresh();
  }, [status, initialStatus, router]);

  useEffect(() => {
    if (status !== "pending") return;
    let stop = false;
    const tick = async () => {
      try {
        const r = await fetch(`/api/orders/${id}`, { cache: "no-store" });
        const j = await r.json();
        if (!stop && j.status) setStatus(j.status);
      } catch {}
    };
    const t = setInterval(tick, 4000);
    const onVis = () => document.visibilityState === "visible" && tick();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [id, status]);

  async function mockPay() {
    await fetch("/api/mock-pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    setStatus("paid");
  }

  if (status === "paid" && !hasAddress) {
    return (
      <>
        <div className="success-icon">✅</div>
        <h1>Төлбөр амжилттай</h1>
        <p className="muted">
          {preorder
            ? "Урьдчилсан захиалга баталгаажлаа. Хүргэлтийн хаягаа оруулна уу — шинэ нөөц ирмэгц хамгийн түрүүнд хүргэнэ."
            : "Одоо хүргэлтийн хаягаа оруулна уу. Хаяг ирсний дараа захиалгыг хүргэлтэнд гаргана."}
        </p>
        <AddressForm id={id} />
        {children}
      </>
    );
  }

  if (status === "paid") {
    return (
      <>
        <div className="success-icon">✅</div>
        <h1>Захиалга баталгаажлаа</h1>
        <p className="status-line">{stateLabel}</p>
        {children}
        <Link className="btn ghost" href="/track">Захиалгын төлөв шалгах</Link>
        <a className="btn ghost" href="/" style={{ marginTop: 8 }}>Нүүр хуудас</a>
      </>
    );
  }

  return (
    <>
      <h1 style={{ fontSize: 26 }}>Төлбөр төлөх</h1>
      <span className="status"><span className="dot" /> Төлбөр хүлээж байна</span>
      {qrSrc && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="qr" src={qrSrc} alt="Төлбөрийн QR код" />
      )}
      <p className="muted">Банкны аппаараа QR уншуулах эсвэл доорх холбоосоор төлнө үү. Төлсний дараа хуудас автоматаар шинэчлэгдэнэ.</p>
      {deeplinks.length > 0 && (
        <div className="banks">
          {deeplinks.map((d) => (
            <a key={d.name + d.link} href={d.link}>
              {d.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={d.logo} alt="" />
              )}
              {d.name}
            </a>
          ))}
        </div>
      )}
      {payUrl && <a className="btn" href={payUrl}>Төлбөр төлөх</a>}
      {children}
      {mock && (
        <div className="mock">
          <p className="muted" style={{ marginTop: 0 }}>Туршилтын горим (PAYMENT_PROVIDER=mock). Жинхэнэ мөнгө татагдахгүй.</p>
          <button className="btn" onClick={mockPay}>Туршилтаар төлсөн болгох</button>
        </div>
      )}
    </>
  );
}
