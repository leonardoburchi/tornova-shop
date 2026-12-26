import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { listProducts } from "@/lib/catalog";
import s from "@/components/shop/shop.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Shop" });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function ShopPage(props: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations("Shop");

  const [software, boards, hardware] = await Promise.all([
    listProducts("software", locale),
    listProducts("board", locale),
    listProducts("hardware", locale),
  ]);

  const families = [
    { href: "/shop/software" as const, title: t("software"), text: t("softwareText"), count: software.length },
    { href: "/shop/boards" as const, title: t("boards"), text: t("boardsText"), count: boards.length },
    { href: "/shop/hardware" as const, title: t("hardware"), text: t("hardwareText"), count: hardware.length },
  ];

  return (
    <section className={s.section}>
      <div className="wrap">
        <div className={s.head}>
          <h1 className={s.title}>{t("title")}</h1>
          <p className={s.lede}>{t("lede")}</p>
        </div>

        <div className={s.grid}>
          {families.map((f) => (
            <Link key={f.href} href={f.href} className={s.card}>
              <div className={s.cardBody}>
                <div className={s.cardTop}>
                  <h2 className={s.cardName}>{f.title}</h2>
                  <span className={s.cardMeta}>
                    {f.count === 1
                      ? t("productsOne", { count: f.count })
                      : t("productsOther", { count: f.count })}
                  </span>
                </div>
                <p className={s.cardText}>{f.text}</p>
                <span style={{ marginTop: "var(--s-2)", fontSize: "var(--t-sm)", fontWeight: 500, color: "var(--accent-link)" }}>
                  {t("browse")} →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
