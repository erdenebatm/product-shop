import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "@/app/admin/actions";
import { getShop } from "@/lib/product";
import { Icon, type IconName } from "./Icon";
import { ADMIN_LABEL, type OrderState } from "@/lib/fulfillment";

export type AdminSection = "dashboard" | "orders" | "product" | "settings";

const NAV: { key: AdminSection; href: string; label: string; short: string; icon: IconName }[] = [
  { key: "dashboard", href: "/admin", label: "Хянах самбар", short: "Самбар", icon: "dashboard" },
  { key: "orders", href: "/admin/orders", label: "Захиалгууд", short: "Захиалга", icon: "orders" },
  { key: "product", href: "/admin/products", label: "Бүтээгдэхүүн", short: "Бараа", icon: "product" },
  { key: "settings", href: "/admin/settings", label: "Тохиргоо", short: "Тохиргоо", icon: "settings" },
];

function LogoutButton({ className }: { className: string }) {
  return (
    <form action={logout}>
      <button className={className}>
        <Icon name="logout" />
        Гарах
      </button>
    </form>
  );
}

/** Админ хуудас бүрийн хүрээ: зүүн талд тогтмол цэс, баруун талд хуудас (утсан дээр цэс дээд талд). */
export async function AdminShell({
  active,
  title,
  flash,
  error,
  actions,
  children,
}: {
  active: AdminSection;
  title: string;
  flash?: string | null;
  error?: string | null;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const shop = await getShop();
  return (
    <div className="adm">
      <aside className="adm-side">
        <div className="adm-brand">
          <div className="adm-brand-name">{shop.shopName}</div>
          <div className="adm-brand-sub">АДМИН</div>
        </div>
        <nav className="adm-nav" aria-label="Админ цэс">
          {NAV.map((n) => (
            <Link key={n.key} href={n.href} aria-current={n.key === active ? "page" : undefined}
              className={n.key === active ? "on" : undefined}>
              <Icon name={n.icon} />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="adm-side-foot">
          <Link href="/" target="_blank"><Icon name="globe" />Сайт руу</Link>
          <LogoutButton className="adm-side-btn" />
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-mtop">
          <div className="adm-mtop-row">
            <span className="adm-mtop-name">{shop.shopName} <small>админ</small></span>
            <LogoutButton className="adm-mtop-out" />
          </div>
        </header>

        {/* Утсан дээр: доод талын таб цэс */}
        <nav className="adm-tabbar" aria-label="Админ цэс">
          {NAV.map((n) => (
            <Link key={n.key} href={n.href} className={n.key === active ? "on" : undefined} aria-current={n.key === active ? "page" : undefined}>
              <Icon name={n.icon} size={22} />
              <span>{n.short}</span>
            </Link>
          ))}
        </nav>

        <main className="adm-page">
          <div className="adm-head">
            <h1>{title}</h1>
            {actions}
          </div>
          {flash && <div className="adm-flash ok"><Icon name="check" />{flash}</div>}
          {error && <div className="adm-flash err">{error}</div>}
          {children}
        </main>
      </div>
    </div>
  );
}

export function Card({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "warn" | "ok" }) {
  return (
    <div className={`adm-card${tone ? " " + tone : ""}`}>
      <div className="adm-card-label">{label}</div>
      <div className="adm-card-value">{value}</div>
      {sub && <div className="adm-card-sub">{sub}</div>}
    </div>
  );
}

export function Panel({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="adm-panel">
      {(title || action) && (
        <div className="adm-panel-head">
          {title && <h2>{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export { orderState } from "@/lib/fulfillment";

export function StatusBadge({ state }: { state: OrderState }) {
  return <span className={`adm-badge ${state}`}>{ADMIN_LABEL[state]}</span>;
}

export function NoAddress() {
  return <span className="adm-badge noaddr">Хаяг оруулаагүй</span>;
}

export const dt = (s: string | null) =>
  s
    ? new Date(s).toLocaleString("mn-MN", {
        timeZone: "Asia/Ulaanbaatar",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
