import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getProduct, listProducts } from "@/lib/catalog";
import { Price } from "@/components/shop/Price";
import s from "@/components/shop/shop.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Shop" });
  return { title: t("softwareTitle") };
}

export default async function SoftwarePage(props: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations("Shop");

  const list = await listProducts("software", locale);
  const products = await Promise.all(list.map((p) => getProduct(p.slug, locale)));

  return (
    <section className={s.section}>
      <div className="wrap">
        <nav className={s.breadcrumb}>
          <Link href="/shop">{t("title")}</Link>
          <span aria-hidden="true">/</span>
          <span>{t("softwareTitle")}</span>
        </nav>

        <div className={s.head}>
          <h1 className={s.title}>{t("softwareTitle")}</h1>
          <p className={s.lede}>{t("softwareLede")}</p>
        </div>

        {products.filter(Boolean).map((product) => (
          <div key={product!.slug} style={{ marginTop: "var(--s-16)" }}>
            <h2 className={s.cardName} style={{ fontSize: "var(--t-xl)", lineHeight: "var(--lh-xl)" }}>
              {product!.name}
            </h2>
            <p className={s.cardText} style={{ marginTop: "var(--s-2)" }}>
              {product!.shortDescription}
            </p>

            <div className={s.plans}>
              {product!.variants.map((v) => (
                <div key={v.sku} className={s.plan}>
                  <div>
                    <div className={s.planName}>{v.name}</div>
                    {v.entitlements && v.entitlements.length > 0 && (
                      <p className={s.planEnt}>
                        {t("unlocks")}: {v.entitlements.join(" · ")}
                      </p>
                    )}
                    {!v.entitlements?.length && v.durationMonths && (
                      <p className={s.planEnt}>{t("duration", { months: v.durationMonths })}</p>
                    )}
                  </div>
                  <Price cents={v.priceCents} className={s.price} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
