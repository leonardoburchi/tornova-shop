import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getCart } from "@/lib/cart";
import { removeFromCartAction, setQuantityAction } from "@/lib/actions";
import { Price } from "@/components/shop/Price";
import s from "@/components/shop/shop.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Cart" });
  return { title: t("title") };
}

export default async function CartPage(props: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations("Cart");
  const cart = await getCart(locale);

  return (
    <section className={s.section}>
      <div className="wrap">
        <h1 className={s.title}>{t("title")}</h1>

        {cart.lines.length === 0 ? (
          <p className={s.lede}>
            {t("empty")}{" "}
            <Link href="/shop">{t("goShopping")} →</Link>
          </p>
        ) : (
          <>
            <div className={s.tableBox} style={{ marginTop: "var(--s-8)" }}>
              <table className={s.cartTable}>
                <thead>
                  <tr>
                    <th>{t("product")}</th>
                    <th>{t("quantity")}</th>
                    <th className={s.num}>{t("unitPrice")}</th>
                    <th className={s.num}>{t("lineTotal")}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {cart.lines.map((line) => (
                    <tr key={line.sku}>
                      <td>
                        <div className={s.planName}>{line.name}</div>
                        <div className={s.planEnt}>
                          {line.variantName} · {line.sku}
                        </div>
                      </td>
                      <td>
                        <form action={setQuantityAction} className={s.qtyForm}>
                          <input type="hidden" name="sku" value={line.sku} />
                          <label className="sr-only" htmlFor={`qty-${line.sku}`}>
                            {t("quantity")}
                          </label>
                          <input
                            id={`qty-${line.sku}`}
                            className={s.qtyInput}
                            type="number"
                            name="qty"
                            min={0}
                            max={99}
                            defaultValue={line.qty}
                          />
                          <button className={s.linkBtn} type="submit">
                            {t("update")}
                          </button>
                        </form>
                      </td>
                      <td className={s.num}>
                        <Price cents={line.unitPriceCents} />
                      </td>
                      <td className={s.num}>
                        <Price cents={line.lineCents} />
                      </td>
                      <td className={s.num}>
                        <form action={removeFromCartAction}>
                          <input type="hidden" name="sku" value={line.sku} />
                          <button className={s.linkBtn} type="submit">
                            {t("remove")}
                          </button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={s.cartFoot}>
              <div>
                <div className={s.cartTotalRow}>
                  <span>{t("net")}</span>
                  <Price cents={cart.netCents} className={s.price} />
                </div>
                <p className={s.btnNote}>{t("vatAtCheckout")}</p>
                {cart.blocked && <p className={s.warning}>{t("blocked")}</p>}
              </div>
              {!cart.blocked && (
                <Link href="/checkout" className={s.btn}>
                  {t("toCheckout")}
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
