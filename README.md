# Онлайн дэлгүүр (Next.js + Neon + Vercel)

Утаснаас захиалдаг, QR / банкны аппаар шууд төлдөг жижиг онлайн дэлгүүр. Олон бүтээгдэхүүн, размер, үлдэгдэл,
урамшуулал (2+1), урьдчилсан захиалга, хүргэлтийн төлөв хяналт, имэйл мэдэгдэлтэй.

📘 **Бүрэн гарын авлага (технологи, холболт, ажиллах зарчим, өөр төсөлд ашиглах):** [`docs/SHOP-GUIDE.md`](docs/SHOP-GUIDE.md)

## Стек
Next.js 16 · React 19 · TypeScript · Neon Postgres · Vercel (+ Blob) · MinuPay / QPay · Resend

## Ажиллуулах
```bash
npm install
cp .env.example .env.local   # утгуудыг бөглөнө (хэзээ ч commit хийхгүй)
npm run dev
```
`DATABASE_URL`-д Neon-ий **branch** (бодит өгөгдлийн хуулбар) ашиглах нь аюулгүй. Хүснэгтүүд анх ажиллахад автоматаар үүснэ.
`PAYMENT_PROVIDER=mock` үед жинхэнэ төлбөргүйгээр туршиж болно.

## Байршуулах
GitHub → Vercel (Import) → Storage: Neon (+ Blob) → Environment Variables → Redeploy. Дэлгэрэнгүйг гарын авлагын §13-аас үз.

## Админ
`/admin` — нууц үг: `ADMIN_PASSWORD`. Хянах самбар, захиалга (ангиллаар, хүргэлтийн товчтой), бүтээгдэхүүн, тохиргоо.

⚠️ Нууц утгуудыг (төлбөрийн нэвтрэх мэдээлэл, нууц үг, API түлхүүр) repo-д **хэзээ ч** бүү оруул — зөвхөн Vercel-ийн Environment Variables-д.
