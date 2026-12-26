import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { addToCartAction } from "@/lib/actions";
import { getProduct } from "@/lib/catalog";
import { BoardThumb } from "@/components/shop/BoardThumb";
import { Price } from "@/components/shop/Price";
import { Star } from "@/components/Logo";
import s from "@/components/shop/shop.module.css";

export const dynamic = "force-dynamic";

type Params = { locale: Locale; board: string };

export async function generateMetadata(props: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { locale, board } = await props.params;
  const product = await getProduct(board, locale);
  if (!product) return {};

  return {
    title: product.seoTitle ?? product.name,
    description: product.seoDescription ?? product.shortDescription ?? undefined,
    alternates: {
      canonical: `/${locale}/shop/${locale === "it" ? "tabelloni" : "scoreboards"}/${board}`,
      languages: {
        it: `/it/shop/tabelloni/${board}`,
        en: `/en/shop/scoreboards/${board}`,
        "x-default": `/en/shop/scoreboards/${board}`,
      },
    },
  };
}

export default async function BoardPage(props: { params: Promise<Params> }) {
  const { locale, board } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations("Shop");

  const product = await getProduct(board, locale);
  if (!product || product.kind !== "board") notFound();

  const variant = product.variants[0];

  return (
    <section className={s.section}>
      <div className="wrap">
        <nav className={s.breadcrumb}>
          <Link href="/shop">{t("title")}</Link>
          <span aria-hidden="true">/</span>
          <Link href="/shop/boards">{t("backToBoards")}</Link>
          <span aria-hidden="true">/</span>
          <span>{product.name}</span>
        </nav>

        <div className={s.detail}>
          <div>
            <div className={s.preview}>
              <BoardThumb boardId={product.boardId} />
            </div>
            <p className={s.previewNote}>{t("previewNote")}</p>

            <h1 className={s.detailTitle} style={{ marginTop: "var(--s-12)" }}>
              {product.name}
            </h1>
            {product.tagline && <p className={s.detailTagline}>{product.tagline}</p>}

            {product.description && (
              <div className={s.body}>
                {product.description.split("\n\n").map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </div>
            )}

            {product.highlights && product.highlights.length > 0 && (
              <>
                <h2 className={s.sectionTitle}>{t("highlights")}</h2>
                <ul className={s.list}>
                  {product.highlights.map((h) => (
                    <li key={h} className={s.listItem}>
                      <Star className={s.listStar} />
                      <p>{h}</p>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {product.faq && product.faq.length > 0 && (
              <>
                <h2 className={s.sectionTitle}>{t("faq")}</h2>
                <div style={{ marginTop: "var(--s-2)", maxWidth: "var(--measure)" }}>
                  {product.faq.map((item) => (
                    <div key={item.question} className={s.faqItem}>
                      <p className={s.faqQ}>{item.question}</p>
                      <p className={s.faqA}>{item.answer}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* ---- il riquadro d'acquisto ---- */}
          <aside className={s.buy}>
            <Price cents={product.fromCents} className={s.buyPrice} />

            <form action={addToCartAction}>
              <input type="hidden" name="sku" value={variant?.sku ?? ""} />
              <button className={s.btn} type="submit" disabled={!variant || !product.fromCents}>
                {t("addToCart")}
              </button>
            </form>

            <dl className={s.facts}>
              {product.collection && (
                <div className={s.fact}>
                  <dt>{t("collection")}</dt>
                  <dd>{product.collection}</dd>
                </div>
              )}
              {product.boardId && (
                <div className={s.fact}>
                  <dt>{t("boardId")}</dt>
                  <dd>{product.boardId}</dd>
                </div>
              )}
              {variant?.boardEntitlement && (
                <div className={s.fact}>
                  <dt>{t("entitlement")}</dt>
                  <dd>{variant.boardEntitlement}</dd>
                </div>
              )}
              {variant?.entitlements && variant.entitlements.length > 0 && (
                <div className={s.fact}>
                  <dt>{t("requires")}</dt>
                  <dd>{variant.entitlements.join(", ")}</dd>
                </div>
              )}
            </dl>
          </aside>
        </div>
      </div>
    </section>
  );
}
