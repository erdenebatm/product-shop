// Бүтээгдэхүүний мэдээллийг Vercel → Settings → Environment Variables-аас өөрчилнө.
// Кодонд гар хүрэх шаардлагагүй.
export const product = {
  name: process.env.PRODUCT_NAME || "Бүтээгдэхүүний нэр",
  tagline: process.env.PRODUCT_TAGLINE || "Нэг товшилтоор захиалаад QR-аар шууд төлөөрэй",
  description:
    process.env.PRODUCT_DESCRIPTION ||
    "Бүтээгдэхүүний дэлгэрэнгүй тайлбарыг PRODUCT_DESCRIPTION хувьсагчид бичнэ үү.",
  price: Number(process.env.PRODUCT_PRICE || 50000), // ₮, бүхэл тоо
  oldPrice: process.env.PRODUCT_OLD_PRICE ? Number(process.env.PRODUCT_OLD_PRICE) : null,
  imageUrl: process.env.PRODUCT_IMAGE_URL || "/product.svg",
  features: (process.env.PRODUCT_FEATURES || "Шуурхай хүргэлт|Баталгаат чанар|Аюулгүй төлбөр")
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean),
  maxQty: Number(process.env.PRODUCT_MAX_QTY || 10),
  requireAddress: process.env.REQUIRE_ADDRESS === "1",
  shopName: process.env.SHOP_NAME || "Миний дэлгүүр",
  contactPhone: process.env.CONTACT_PHONE || "",
};

export function formatMNT(n: number) {
  return new Intl.NumberFormat("mn-MN").format(n) + "₮";
}
