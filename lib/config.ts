// Анхдагч утгууд: админаас бүтээгдэхүүнээ оруулаагүй үед (эсвэл DB холбогдоогүй үед) эдгээрийг харуулна.
// Бодит бүтээгдэхүүнийг /admin/product хуудаснаас оруулна.
export const envProduct = {
  name: process.env.PRODUCT_NAME || "Бүтээгдэхүүний нэр",
  tagline: process.env.PRODUCT_TAGLINE || "Нэг товшилтоор захиалаад QR-аар шууд төлөөрэй",
  description:
    process.env.PRODUCT_DESCRIPTION || "Бүтээгдэхүүний дэлгэрэнгүй тайлбарыг админ хэсгээс оруулна уу.",
  price: Number(process.env.PRODUCT_PRICE || 50000),
  oldPrice: process.env.PRODUCT_OLD_PRICE ? Number(process.env.PRODUCT_OLD_PRICE) : null,
  imageUrl: process.env.PRODUCT_IMAGE_URL || "",
  features: (process.env.PRODUCT_FEATURES || "Шуурхай хүргэлт|Баталгаат чанар|Аюулгүй төлбөр")
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean),
  maxQty: Number(process.env.PRODUCT_MAX_QTY || 10),
};

export const envShop = {
  shopName: process.env.SHOP_NAME || "Миний дэлгүүр",
  contactPhone: process.env.CONTACT_PHONE || "",
  notifyEmail: process.env.ADMIN_EMAIL || "",
  emailFrom: "",
};

export function formatMNT(n: number) {
  return new Intl.NumberFormat("mn-MN").format(n) + "₮";
}
