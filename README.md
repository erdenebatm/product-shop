# 1 бүтээгдэхүүний захиалгын хуудас

Next.js + Neon (Postgres) + Vercel. Хэрэглэгч нэг хуудсан дээр захиалаад QR / банкны аппаар шууд төлнө.
Компьютергүйгээр, зөвхөн утас/браузераас GitHub → Vercel → Neon ашиглан байршуулна.

## Бүтэц
| Зам | Үүрэг |
|---|---|
| `/` | Бүтээгдэхүүний хуудас + захиалгын форм |
| `/order/[id]` | QR, банкны холбоос, төлбөрийн төлөв (4 сек тутам шалгана) |
| `/admin` | Захиалгын жагсаалт, орлого (нууц үг: `ADMIN_PASSWORD`) |
| `/api/payment/callback` | Төлбөрийн провайдерын webhook (гарын үсэгтэй, провайдераас дахин шалгана) |
| `lib/payments/` | `mock`, `minu`, `qpay` адаптерууд |

Өгөгдлийн сангийн хүснэгт анх ажиллахад автоматаар үүснэ — migration ажиллуулах шаардлагагүй.

## Байршуулах (утаснаас)
1. **Vercel** (vercel.com) → GitHub-аар нэвтрэх → **Add New → Project** → энэ repo-г **Import** → **Deploy**.
2. Project → **Storage** → **Create Database → Neon** → энэ project-д **Connect**. (`DATABASE_URL` автоматаар нэмэгдэнэ.)
3. Project → **Settings → Environment Variables** — `.env.example`-д байгаа утгуудыг нэмнэ.
   Хамгийн багадаа: `ADMIN_PASSWORD`, `CALLBACK_SECRET`, `PRODUCT_NAME`, `PRODUCT_PRICE`.
4. **Deployments → ⋯ → Redeploy** (env өөрчилсөн болгонд).
5. Сайтаа нээж туршилтын захиалга хийнэ (`PAYMENT_PROVIDER=mock`), `/admin` дээр харагдаж байгаа эсэхийг шалгана.

## Жинхэнэ төлбөр асаах
- **MinuPay:** `lib/payments/minu.ts`-д MinuPay API-ийн нэхэмжлэх үүсгэх ба төлөлт шалгах дуудлагыг нэмээд
  `PAYMENT_PROVIDER=minu` болгоно.
- **QPay:** `QPAY_USERNAME`, `QPAY_PASSWORD`, `QPAY_INVOICE_CODE`-ийг тохируулаад `PAYMENT_PROVIDER=qpay`.

⚠️ Жинхэнэ борлуулалт эхлэхээс өмнө `PAYMENT_PROVIDER`-ийг `mock`-оос заавал сольж, redeploy хийнэ үү.
