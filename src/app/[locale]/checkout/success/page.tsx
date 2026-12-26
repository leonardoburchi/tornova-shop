import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getOrderByNumber } from "@/lib/orders";
import { Price } from "@/components/shop/Price";
import s from "@/components/shop/shop.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Checkout" });
  return { title: t("successTitle"), robots: { index: false } };
}

const STATUS_KEY: Record<string, string> = {
  pending: "statusPending",
  paid: "statusPaid",
  fulfilled: "statusFulfilled",
};

export default async function SuccessPage(props: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ order?: string }>;
}) {
  const { locale } = await props.params;
  const { order: number } = await props.searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("Checkout");

  const order = number ? await getOrderByNumber(number) : null;

  return (
    <section className={s.section}>
      <div className="wrap">
        <div className={s.head}>
          <h1 className={s.title}>{t("successTitle")}</h1>
          <p className={s.lede}>{t("successLede")}</p>
        </div>

        {!order ? (
          <p className={s.warning} style={{ marginTop: "var(--s-8)" }}>
            {t("notFound")}
          </p>
        ) : (
          <div className={s.buy} style={{ marginTop: "var(--s-8)", maxWidth: 520 }}>
            <dl className={s.facts} style={{ paddingTop: 0, borderTop: 0 }}>
              <div className={s.fact}>
                <dt>{t("orderNumber")}</dt>
                <dd>{order.number}</dd>
              </div>
              <div className={s.fact}>
                <dt>{t("orderStatus")}</dt>
                <dd>{t(STATUS_KEY[order.status] ?? "statusPending")}</dd>
              </div>
              <div className={s.fact}>
                <dt>{t("net")}</dt>
                <dd>
                  <Price cents={order.subtotalCents} />
                </dd>
              </div>
              <div className={s.fact}>
                <dt>{t("vat")}</dt>
                <dd>
                  <Price cents={order.vatCents} />
                </dd>
              </div>
              <div className={s.fact}>
                <dt>{t("total")}</dt>
                <dd>
                  <Price cents={order.totalCents} />
                </dd>
              </div>
              <div className={s.fact}>
                <dt>{t("vatRegime")}</dt>
                <dd style={{ textAlign: "right", fontFamily: "var(--font-sans)" }}>
                  {order.vatNote}
                </dd>
              </div>
            </dl>
            <Link href="/shop" className={s.btn}>
              {t("title") === "Checkout" ? "Shop" : "Shop"}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
