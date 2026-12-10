import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin-auth";
import { getShop } from "@/lib/product";
import { getProvider } from "@/lib/payments";
import { AdminShell, Panel } from "@/components/admin/ui";
import { saveShop, testEmail, testPayment } from "../actions";
import { emailConfigured } from "@/lib/notify";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Тохиргоо — Админ", robots: { index: false } };

const PROVIDER_LABEL: Record<string, string> = { minu: "MinuPay", qpay: "QPay", mock: "Туршилтын горим" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ m?: string; t?: string; mail?: string }> }) {
  await requireAdmin();
  const { m, t, mail } = await searchParams;
  const mailRes = mail ? { ok: mail.startsWith("ok:"), text: mail.replace(/^(ok|err):/, "") } : null;
  const hasKey = emailConfigured();
  const shop = await getShop();
  const provider = getProvider().name;
  const test = t ? { ok: t.startsWith("ok:"), text: t.replace(/^(ok|err):/, "") } : null;
  const merchant = process.env.MINUPAY_MERCHANT_CODE || "";

  return (
    <AdminShell active="settings" title="Тохиргоо" flash={m === "saved" ? "Хадгаллаа" : null}>
      <div className="adm-form-grid">
        <Panel title="Дэлгүүр">
          <form action={saveShop} className="adm-fields">
            <label className="adm-field">
              <span>Дэлгүүрийн нэр</span>
              <input name="shopName" defaultValue={shop.shopName} maxLength={80} className="adm-input" />
            </label>
            <label className="adm-field">
              <span>Холбоо барих утас <small>(сайтын дээд буланд)</small></span>
              <input name="contactPhone" defaultValue={shop.contactPhone} inputMode="tel" maxLength={30} className="adm-input" />
            </label>
            <label className="adm-field">
              <span>Мэдэгдэл авах имэйл <small>(шинэ захиалга ирэхэд; хэд хэдийг таслалаар)</small></span>
              <input name="notifyEmail" type="text" inputMode="email" defaultValue={shop.notifyEmail} placeholder="name@gmail.com" className="adm-input" />
            </label>
            <label className="adm-field">
              <span>Илгээгч имэйл <small>(Resend-д баталгаажсан домэйн, жишээ нь noreply@mydata.mn)</small></span>
              <input name="emailFrom" type="text" inputMode="email" defaultValue={shop.emailFrom} placeholder="noreply@mydata.mn" className="adm-input" />
            </label>
            <div><button className="adm-btn">Хадгалах</button></div>
          </form>
        </Panel>

        <Panel title="Имэйл мэдэгдэл">
          <div className="adm-kv">
            <div><span>Resend түлхүүр</span><b>{hasKey ? "Тохируулсан" : "Байхгүй"}</b></div>
            <div><span>Хүлээн авагч</span><b>{shop.notifyEmail || "—"}</b></div>
            <div><span>Илгээгч</span><b>{process.env.EMAIL_FROM || shop.emailFrom || "onboarding@resend.dev"}</b></div>
          </div>
          {!hasKey && (
            <p className="adm-flash err">Vercel дээр RESEND_API_KEY нэмж redeploy хийснээр имэйл илгээгдэнэ.</p>
          )}
          {mailRes && <p className={`adm-flash ${mailRes.ok ? "ok" : "err"}`}>{mailRes.text}</p>}
          <form action={testEmail}>
            <button className="adm-btn ghost" disabled={!hasKey || !shop.notifyEmail}>Туршилтын имэйл илгээх</button>
          </form>
          <p className="adm-muted small">Төлбөр төлөгдмөгц болон худалдан авагч хаягаа оруулмагц имэйл очно.</p>
        </Panel>

        <Panel title="Төлбөр">
          <div className="adm-kv">
            <div><span>Төлбөрийн шийдэл</span><b>{PROVIDER_LABEL[provider] || provider}</b></div>
            {provider === "minu" && merchant && (
              <div><span>Мерчант</span><b className="mono">{merchant.replace(/^(.{6}).*(.{4})$/, "$1…$2")}</b></div>
            )}
          </div>
          {provider === "mock" && (
            <p className="adm-flash err">Жинхэнэ төлбөр татахгүй байна. Vercel дээр MINUPAY_* хувьсагчдыг нэмж redeploy хийнэ үү.</p>
          )}
          {test && <p className={`adm-flash ${test.ok ? "ok" : "err"}`}>{test.text}</p>}
          <form action={testPayment}>
            <button className="adm-btn ghost">Холболт шалгах</button>
          </form>
          <p className="adm-muted small">Нэхэмжлэх үүсгэхгүйгээр зөвхөн нэвтрэлтийг шалгана.</p>
        </Panel>
      </div>
    </AdminShell>
  );
}
