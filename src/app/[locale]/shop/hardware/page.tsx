import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { listProducts } from "@/lib/catalog";
import { Price } from "@/components/shop/Price";
import s from "@/components/shop/shop.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Shop" });
  return { title: t("hardwareTitle") };
}

export default async function HardwarePage(props: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations("Shop");

  const items = await listProducts("hardware", locale);

  return (
    <section className={s.section}>
      <div className="wrap">
        <nav className={s.breadcrumb}>
          <Link href="/shop">{t("title")}</Link>
          <span aria-hidden="true">/</span>
          <span>{t("hardwareTitle")}</span>
        </nav>

        <div className={s.head}>
          <h1 className={s.title}>{t("hardwareTitle")}</h1>
          <p className={s.lede}>{t("hardwareLede")}</p>
        </div>

        <div className={s.grid}>
          {items.map((item) => (
            <article key={item.slug} className={s.card}>
              <div className={s.cardBody}>
                <div className={s.cardTop}>
                  <h2 className={s.cardName}>{item.name}</h2>
                  <Price
                    cents={item.fromCents}
                    className={item.fromCents ? s.price : `${s.price} ${s.priceTbd}`}
                  />
                </div>
                {item.tagline && <p className={s.cardMeta}>{item.tagline}</p>}
                <p className={s.cardText}>{item.shortDescription}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
