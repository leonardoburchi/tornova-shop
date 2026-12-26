import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { listLicenses, listOrders } from "@/lib/account";
import { requireUser } from "@/lib/session";
import { SignOutButton } from "@/components/account/SignOutButton";
import s from "@/components/shop/shop.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Account" });
  return { title: t("title"), robots: { index: false } };
}

export default async function AccountPage(props: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations("Account");
  const user = await requireUser(locale);

  const [licenses, orders] = await Promise.all([listLicenses(user.id), listOrders(user.id)]);

  return (
    <section className={s.section}>
      <div className="wrap">
        <div className={s.head}>
          <h1 className={s.title}>{t("hello", { name: user.name || user.email })}</h1>
          <p className={s.lede}>{t("lede")}</p>
        </div>

        <div className={s.grid}>
          <Link href="/account/licenses" className={s.card}>
            <div className={s.cardBody}>
              <div className={s.cardTop}>
                <h2 className={s.cardName}>{t("licenses")}</h2>
                <span className={s.cardMeta}>{licenses.length}</span>
              </div>
              <p className={s.cardText}>{t("noLicenses")}</p>
            </div>
          </Link>

          <Link href="/account/orders" className={s.card}>
            <div className={s.cardBody}>
              <div className={s.cardTop}>
                <h2 className={s.cardName}>{t("orders")}</h2>
                <span className={s.cardMeta}>{orders.length}</span>
              </div>
              <p className={s.cardText}>{user.email}</p>
            </div>
          </Link>
        </div>

        <p style={{ marginTop: "var(--s-12)" }}>
          <SignOutButton />
        </p>
      </div>
    </section>
  );
}
