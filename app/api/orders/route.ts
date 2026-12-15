import { NextResponse, after } from "next/server";
import { sweepNotifications } from "@/lib/notify";
import crypto from "crypto";
import { db } from "@/lib/db";
import { getHomeProduct, getProductById } from "@/lib/product";
import { getProvider, callbackToken } from "@/lib/payments";
import { baseUrl } from "@/lib/url";
import { normPhone } from "@/lib/fulfillment";
import { deferredFree, effectiveMaxQty, freeUnits } from "@/lib/promo";
import { getAvailable } from "@/lib/stock";

export const dynamic = "force-dynamic";

const clean = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Буруу хүсэлт" }, { status: 400 });
  }

  // Хаягийг төлбөр амжилттай болсны дараа асууна (/api/orders/[id]/address)
  const phone = normPhone(clean(body.phone, 20));
  const quantity = Math.floor(Number(body.quantity));
  const product = typeof body.productId === "string" && body.productId ? await getProductById(body.productId) : await getHomeProduct();
  if (!product) return NextResponse.json({ error: "Бүтээгдэхүүн олдсонгүй" }, { status: 404 });
  if (!product.active) return NextResponse.json({ error: "Одоогоор захиалга авахгүй байна" }, { status: 400 });
  // Размертэй бүтээгдэхүүнд размер заавал
  let size: string | null = null;
  if (product.sizes.length) {
    size = typeof body.size === "string" ? body.size.trim() : "";
    if (!size || !product.sizes.includes(size)) return NextResponse.json({ error: "Размераа сонгоно уу" }, { status: 400 });
  }

  if (!/^\+?\d{8,12}$/.test(phone)) return NextResponse.json({ error: "Утасны дугаар буруу байна" }, { status: 400 });
  const maxQty = effectiveMaxQty(product.maxQty, { buy: product.promoBuy, free: product.promoFree });
  if (!Number.isFinite(quantity) || quantity < 1 || quantity > maxQty)
    return NextResponse.json({ error: `Тоо ширхэг 1-${maxQty} байна` }, { status: 400 });

  // Үнийг үргэлж серверт тооцно — хэрэглэгчээс ирсэн үнэд итгэхгүй.
  const unitPrice = product.price;
  const amount = unitPrice * quantity;
  const freeQty = freeUnits(quantity, { buy: product.promoBuy, free: product.promoFree });
  // Нөөц: урьдчилсан захиалгад хуваарилснаас бусдыг л зарна
  const { available } = await getAvailable(product, size);
  let isPreorder = false;
  let freeLater = 0;
  if (available !== null && quantity <= available) {
    // Төлбөртэй ширхэг багтаж байна; бэлэг багтахгүй бол нөөц ирэхэд хүргэнэ
    freeLater = deferredFree(quantity, available, { buy: product.promoBuy, free: product.promoFree });
  } else if (available !== null) {
    if (available > 0) {
      return NextResponse.json({ error: `Үлдэгдэл хүрэлцэхгүй байна: ${size ? `${size} размер ` : ""}${available} ширхэг үлдсэн` }, { status: 409 });
    }
    // Нөөц бүрэн дууссан: худалдан авагч урьдчилсан захиалгыг зөвшөөрсөн бол л авна
    if (!product.preorderEnabled) return NextResponse.json({ error: "Уучлаарай, бүтээгдэхүүн дууссан байна" }, { status: 409 });
    if (body.preorder !== true)
      return NextResponse.json({ error: "Нөөц дууссан байна. Урьдчилан захиалах уу?", code: "preorder" }, { status: 409 });
    isPreorder = true;
  }
  const id = crypto.randomUUID();
  const provider = getProvider();

  try {
    const sql = await db();
    await sql`
      INSERT INTO orders (id, phone, quantity, free_qty, unit_price, amount, provider, product_name, is_preorder, free_later, product_id, size)
      VALUES (${id}, ${phone}, ${quantity}, ${freeQty}, ${unitPrice}, ${amount}, ${provider.name}, ${product.name}, ${isPreorder}, ${freeLater}, ${product.id}, ${size})`;

    const base = baseUrl(req);
    const invoice = await provider.createInvoice({
      orderId: id,
      amount,
      description: `${isPreorder ? "Urid " : ""}${product.name}${size ? ` (${size})` : ""} x${quantity}${freeQty ? ` +${freeQty} unegui` : ""}`.slice(0, 100),
      callbackUrl: `${base}/api/payment/callback?order=${id}&t=${callbackToken(id)}`,
      returnUrl: `${base}/order/${id}`,
      customerPhone: phone,
    });
    const { invoiceId, ...paymentData } = invoice;
    await sql`UPDATE orders SET invoice_id = ${invoiceId}, payment_data = ${JSON.stringify(paymentData)}::jsonb WHERE id = ${id}`;

    after(() => sweepNotifications().catch(() => {}));
    return NextResponse.json({ id });
  } catch (e) {
    console.error("Захиалга үүсгэхэд алдаа:", e);
    return NextResponse.json(
      { error: "Төлбөрийн нэхэмжлэх үүсгэж чадсангүй. Түр хүлээгээд дахин оролдоно уу." },
      { status: 502 }
    );
  }
}
