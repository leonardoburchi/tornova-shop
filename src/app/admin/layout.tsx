import type { Metadata } from "next";
import Link from "next/link";
import { Archivo, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { requireStaff } from "@/lib/admin";
import { Logo } from "@/components/Logo";
import s from "./admin.module.css";
import "../globals.css";

const display = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500"], variable: "--tn-space-grotesk", display: "swap" });
const sans = Archivo({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--tn-archivo", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--tn-jetbrains-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Backend · Tornova", template: "%s · Backend Tornova" },
  robots: { index: false, follow: false },
};

const PAGES = [
  { href: "/admin", label: "Cruscotto" },
  { href: "/admin/prezzi", label: "Prezzi" },
  { href: "/admin/ordini", label: "Ordini" },
  { href: "/admin/licenze", label: "Licenze" },
  { href: "/admin/coda", label: "Coda" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();

  return (
    <html lang="it" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="sala">
        <div className={s.shell}>
          <aside className={s.side}>
            <Link href="/admin" className={s.brand}>
              <Logo size={26} />
              <b>
                Tornova
                <span>Backend</span>
              </b>
            </Link>

            <nav className={s.nav}>
              {PAGES.map((p) => (
                <Link key={p.href} href={p.href}>
                  {p.label}
                </Link>
              ))}
            </nav>

            <p className={s.who}>
              {staff.name}
              <br />
              {staff.email}
              <br />
              {staff.role}
            </p>
          </aside>

          <main className={s.main}>{children}</main>
        </div>
      </body>
    </html>
  );
}
