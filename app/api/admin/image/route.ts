import { NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX = 3 * 1024 * 1024;

// Бүтээгдэхүүний зураг: браузер өөрөө жижигрүүлээд илгээнэ, DB-д хадгална.
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  const mime = (req.headers.get("content-type") || "").split(";")[0].trim();
  if (!ALLOWED.includes(mime)) return NextResponse.json({ error: "Зөвхөн JPG, PNG, WEBP зураг" }, { status: 400 });
  const buf = Buffer.from(await req.arrayBuffer());
  if (!buf.length || buf.length > MAX) return NextResponse.json({ error: "Зураг 3MB-аас ихгүй байна" }, { status: 400 });

  const id = crypto.randomUUID().replace(/-/g, "");
  const sql = await db();
  await sql`INSERT INTO images (id, mime, data) VALUES (${id}, ${mime}, ${buf.toString("base64")})`;
  return NextResponse.json({ id });
}
