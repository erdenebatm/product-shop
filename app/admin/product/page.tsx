import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";

// Хуучин холбоос: бүтээгдэхүүний жагсаалт руу шилжүүлнэ
export default async function OldProductPage() {
  await requireAdmin();
  redirect("/admin/products");
}
