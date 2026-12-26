import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getCart } from "@/lib/cart";
import { stripeConfigured } from "@/lib/stripe";
import { CheckoutForm } from "@/components/shop/CheckoutForm";
import { Price } from "@/components/shop/Price";
import s from "@/components/shop/shop.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Checkout" });
  return { title: t("title"), robots: { index: false } };
}

export default async function CheckoutPage(props: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations("Checkout");
  const tc = await getTranslations("Cart");

  const cart = await getCart(locale);
  if (cart.lines.length === 0) redirect({ href: "/cart", locale });

  return (
    <section className={s.section}>
      <div className="wrap">
        <nav className={s.breadcrumb}>
          <Link href="/cart">{tc("title")}</Link>
          <span aria-hidden="true">/</span>
          <span>{t("title")}</span>
        </nav>

        <div className={s.head}>
          <h1 className={s.title}>{t("title")}</h1>
          <p className={s.lede}>{t("lede")}</p>
        </div>

        <div className={s.detail} style={{ marginTop: "var(--s-12)" }}>
          <CheckoutForm
            canPay={stripeConfigured()}
            devPay={process.env.DEV_FAKE_PAYMENTS === "true"}
          />

          <aside className={s.buy}>
            <h2 className={s.sectionTitle} style={{ marginTop: 0 }}>
              {t("summary")}
            </h2>
            <ul className={s.summaryList}>
              {cart.lines.map((line) => (
                <li key={line.sku} className={s.summaryLine}>
                  <span>
                    {line.name}
                    {line.qty > 1 ? ` × ${line.qty}` : ""}
                    <span className={s.planEnt}>{line.variantName}</span>
                  </span>
                  <Price cents={line.lineCents} className={s.price} />
                </li>
              ))}
            </ul>
            <dl className={s.facts}>
              <div className={s.fact}>
                <dt>{t("net")}</dt>
                <dd>
                  <Price cents={cart.netCents} />
                </dd>
              </div>
            </dl>
            <p className={s.btnNote}>{tc("vatAtCheckout")}</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
