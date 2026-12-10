# 1 бүтээгдэхүүний захиалгын хуудас

Next.js + Neon (Postgres) + Vercel. Хэрэглэгч нэг хуудсан дээр захиалаад QR / банкны аппаар шууд төлнө.
Компьютергүйгээр, зөвхөн утас/браузераас GitHub → Vercel → Neon ашиглан байршуулна.

## Бүтэц
| Зам | Үүрэг |
|---|---|
| `/` | Бүтээгдэхүүний хуудас + захиалгын форм |
| `/order/[id]` | QR, банкны холбоос, төлбөрийн төлөв (4 сек тутам шалгана) |
| `/admin` | Админ: хянах самбар, захиалга (хүргэсэн тэмдэглэх), бүтээгдэхүүн (нэр, үнэ, тайлбар, зураг), тохиргоо. Нууц үг: `ADMIN_PASSWORD` |
| `/api/payment/callback` | Төлбөрийн провайдерын webhook (гарын үсэгтэй, провайдераас дахин шалгана) |
| `lib/payments/` | `mock`, `minu`, `qpay` адаптерууд |

Өгөгдлийн сангийн хүснэгт анх ажиллахад автоматаар үүснэ — migration ажиллуулах шаардлагагүй.
Бүтээгдэхүүний мэдээлэл, зургийг `/admin/product`-оос оруулна (Neon-д хадгалагдана); `PRODUCT_*` env нь зөвхөн анхдагч утга.

## Байршуулах (утаснаас)
1. **Vercel** (vercel.com) → GitHub-аар нэвтрэх → **Add New → Project** → энэ repo-г **Import** → **Deploy**.
2. Project → **Storage** → **Create Database → Neon** → энэ project-д **Connect**. (`DATABASE_URL` автоматаар нэмэгдэнэ.)
3. Project → **Settings → Environment Variables** — `.env.example`-д байгаа утгуудыг нэмнэ.
   Хамгийн багадаа: `ADMIN_PASSWORD`, `CALLBACK_SECRET`, `PRODUCT_NAME`, `PRODUCT_PRICE`.
4. **Deployments → ⋯ → Redeploy** (env өөрчилсөн болгонд).
5. Сайтаа нээж туршилтын захиалга хийнэ (`PAYMENT_PROVIDER=mock`), `/admin` дээр харагдаж байгаа эсэхийг шалгана.

## Жинхэнэ төлбөр асаах
- **MinuPay (mydata.mn-тэй ижил):** `MINUPAY_USERNAME`, `MINUPAY_PASSWORD`, `MINUPAY_MERCHANT_CODE`-ийг
  тохируулахад автоматаар асна (`PAYMENT_PROVIDER` заах шаардлагагүй).
- **QPay:** `QPAY_USERNAME`, `QPAY_PASSWORD`, `QPAY_INVOICE_CODE`-ийг тохируулаад `PAYMENT_PROVIDER=qpay`.

⚠️ `PAYMENT_PROVIDER=mock` гэж тохируулсан бол жинхэнэ борлуулалтын өмнө устгаж эсвэл сольж, redeploy хийнэ үү.
