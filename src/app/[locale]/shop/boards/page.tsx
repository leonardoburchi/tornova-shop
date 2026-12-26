import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getProduct, listProducts } from "@/lib/catalog";
import { BoardThumb } from "@/components/shop/BoardThumb";
import { Price } from "@/components/shop/Price";
import s from "@/components/shop/shop.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Shop" });
  return { title: t("boardsTitle") };
}

export default async function BoardsPage(props: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations("Shop");

  const list = await listProducts("board", locale);
  const boards = (await Promise.all(list.map((p) => getProduct(p.slug, locale)))).filter(
    (p) => p !== null,
  );

  return (
    <section className={s.section}>
      <div className="wrap-wide">
        <nav className={s.breadcrumb}>
          <Link href="/shop">{t("title")}</Link>
          <span aria-hidden="true">/</span>
          <span>{t("boardsTitle")}</span>
        </nav>

        <div className={s.head}>
          <h1 className={s.title}>{t("boardsTitle")}</h1>
          <p className={s.lede}>{t("boardsLede")}</p>
        </div>

        <div className={`${s.grid} ${s.gridWide}`}>
          {boards.map((board) => (
            <Link
              key={board.slug}
              href={{ pathname: "/shop/boards/[board]", params: { board: board.slug } }}
              className={s.card}
            >
              <BoardThumb boardId={board.boardId} />
              <div className={s.cardBody}>
                <div className={s.cardTop}>
                  <h2 className={s.cardName}>{board.name}</h2>
                  <Price
                    cents={board.fromCents}
                    className={board.fromCents ? s.price : `${s.price} ${s.priceTbd}`}
                  />
                </div>
                <p className={s.cardText}>{board.tagline}</p>
                {board.collection && (
                  <div className={s.pills}>
                    <span className={s.pill}>{board.collection}</span>
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
