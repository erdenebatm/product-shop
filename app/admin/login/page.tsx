import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { isAdmin } from "@/lib/admin-auth";
import { getShop } from "@/lib/product";
import { login } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Админ нэвтрэх", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  if (await isAdmin()) redirect("/admin");
  const { e } = await searchParams;
  const shop = await getShop();
  const noPass = !process.env.ADMIN_PASSWORD;

  return (
    <main className="adm-login">
      <form action={login} className="adm-login-card">
        <div className="adm-login-brand">{shop.shopName}</div>
        <div className="adm-brand-sub" style={{ color: "var(--a-muted)" }}>АДМИН</div>
        <h1>Нэвтрэх</h1>
        {noPass ? (
          <p className="adm-flash err">Vercel дээр ADMIN_PASSWORD тохируулаагүй байна.</p>
        ) : (
          <>
            <label className="adm-field">
              <span>Нууц үг</span>
              <input name="password" type="password" required autoFocus autoComplete="current-password" className="adm-input" />
            </label>
            {e && <p className="adm-flash err">Нууц үг буруу байна</p>}
            <button className="adm-btn full">Нэвтрэх</button>
          </>
        )}
      </form>
    </main>
  );
}
