import { NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/lib/db";
import { product } from "@/lib/config";
import { getProvider, callbackToken } from "@/lib/payments";
import { baseUrl } from "@/lib/url";

export const dynamic = "force-dynamic";

const clean = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Буруу хүсэлт" }, { status: 400 });
  }

  const name = clean(body.name, 100);
  const phone = clean(body.phone, 20).replace(/[\s-]/g, "");
  const email = clean(body.email, 120) || null;
  const address = clean(body.address, 500) || null;
  const note = clean(body.note, 500) || null;
  const quantity = Math.floor(Number(body.quantity));

  if (!name) return NextResponse.json({ error: "Нэрээ оруулна уу" }, { status: 400 });
  if (!/^\+?\d{8,12}$/.test(phone)) return NextResponse.json({ error: "Утасны дугаар буруу байна" }, { status: 400 });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return NextResponse.json({ error: "Имэйл хаяг буруу байна" }, { status: 400 });
  if (product.requireAddress && !address) return NextResponse.json({ error: "Хүргэлтийн хаягаа оруулна уу" }, { status: 400 });
  if (!Number.isFinite(quantity) || quantity < 1 || quantity > product.maxQty)
    return NextResponse.json({ error: `Тоо ширхэг 1-${product.maxQty} байна` }, { status: 400 });

  // Үнийг үргэлж серверт тооцно — хэрэглэгчээс ирсэн үнэд итгэхгүй.
  const unitPrice = product.price;
  const amount = unitPrice * quantity;
  const id = crypto.randomUUID();
  const provider = getProvider();

  try {
    const sql = await db();
    await sql`
      INSERT INTO orders (id, customer_name, phone, email, address, note, quantity, unit_price, amount, provider)
      VALUES (${id}, ${name}, ${phone}, ${email}, ${address}, ${note}, ${quantity}, ${unitPrice}, ${amount}, ${provider.name})`;

    const base = baseUrl(req);
    const invoice = await provider.createInvoice({
      orderId: id,
      amount,
      description: `${product.name} x${quantity}`.slice(0, 100),
      callbackUrl: `${base}/api/payment/callback?order=${id}&t=${callbackToken(id)}`,
      returnUrl: `${base}/order/${id}`,
      customerPhone: phone,
    });
    const { invoiceId, ...paymentData } = invoice;
    await sql`UPDATE orders SET invoice_id = ${invoiceId}, payment_data = ${JSON.stringify(paymentData)}::jsonb WHERE id = ${id}`;

    return NextResponse.json({ id });
  } catch (e) {
    console.error("Захиалга үүсгэхэд алдаа:", e);
    return NextResponse.json(
      { error: "Төлбөрийн нэхэмжлэх үүсгэж чадсангүй. Түр хүлээгээд дахин оролдоно уу." },
      { status: 502 }
    );
  }
}
