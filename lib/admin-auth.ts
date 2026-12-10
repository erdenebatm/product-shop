import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "adm";
const MAX_AGE = 7 * 24 * 3600; // 7 хоног

// Нууц үг солигдвол бүх хуучин сешн хүчингүй болно.
const key = () => `${process.env.ADMIN_PASSWORD || ""}|${process.env.CALLBACK_SECRET || "s"}`;
const sign = (exp: number) => crypto.createHmac("sha256", key()).update(String(exp)).digest("hex");

function safeEqual(a: string, b: string) {
  const x = crypto.createHash("sha256").update(a).digest();
  const y = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(x, y);
}

export function passwordMatches(given: string) {
  const pass = process.env.ADMIN_PASSWORD;
  return !!pass && safeEqual(given, pass);
}

export async function isAdmin() {
  if (!process.env.ADMIN_PASSWORD) return false;
  const v = (await cookies()).get(COOKIE)?.value || "";
  const [exp, sig] = v.split(".");
  const n = Number(exp);
  return !!sig && n > Date.now() / 1000 && safeEqual(sig, sign(n));
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function startSession() {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}
