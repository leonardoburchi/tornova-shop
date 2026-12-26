import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { listOrders } from "@/lib/account";
import { requireUser } from "@/lib/session";
import { Price } from "@/components/shop/Price";
import s from "@/components/shop/shop.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Account" });
  return { title: t("orders"), robots: { index: false } };
}

const STATUS: Record<string, string> = {
  pending: "orderPending",
  paid: "orderPaid",
  fulfilled: "orderFulfilled",
  shipped: "orderShipped",
  cancelled: "orderCancelled",
  refunded: "orderRefunded",
};

export default async function OrdersPage(props: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations("Account");
  const format = await getFormatter();
  const user = await requireUser(locale);

  const orders = await listOrders(user.id);

  return (
    <section className={s.section}>
      <div className="wrap">
        <nav className={s.breadcrumb}>
          <Link href="/account">{t("title")}</Link>
          <span aria-hidden="true">/</span>
          <span>{t("orders")}</span>
        </nav>

        <h1 className={s.title}>{t("orders")}</h1>

        {orders.length === 0 ? (
          <p className={s.lede}>{t("noOrders")}</p>
        ) : (
          <div className={s.tableBox} style={{ marginTop: "var(--s-8)" }}>
            <table className={s.cartTable}>
              <thead>
                <tr>
                  <th>{t("orderNumber")}</th>
                  <th>{t("orderDate")}</th>
                  <th>{t("orderStatus")}</th>
                  <th className={s.num}>{t("orderTotal")}</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className={s.mono}>{o.number}</td>
                    <td className={s.mono}>{format.dateTime(o.createdAt, "short")}</td>
                    <td>{t(STATUS[o.status] ?? "orderPending")}</td>
                    <td className={s.num}>
                      <Price cents={o.totalCents} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
