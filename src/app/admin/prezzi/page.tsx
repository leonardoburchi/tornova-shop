import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { product, productTranslation, variant } from "@/db/schema";
import { updatePriceAction } from "@/lib/admin-actions";
import { euroInput } from "@/lib/format";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Prezzi" };

const KIND: Record<string, string> = {
  software: "Software",
  board: "Tabellone",
  hardware: "Hardware",
  bundle: "Bundle",
};

export default async function PricesPage() {
  const rows = await db
    .select({
      sku: variant.sku,
      variantName: variant.name,
      priceCents: variant.priceCents,
      kind: product.kind,
      slug: product.slug,
      name: productTranslation.name,
      status: product.status,
    })
    .from(variant)
    .innerJoin(product, eq(product.id, variant.productId))
    .innerJoin(productTranslation, eq(productTranslation.productId, product.id))
    .where(eq(productTranslation.locale, "it"))
    .orderBy(asc(product.kind), asc(product.sort), asc(variant.sku));

  const missing = rows.filter((r) => r.priceCents === 0).length;

  return (
    <>
      <h1 className={s.h1}>Prezzi</h1>
      <p className={s.lede}>
        In euro, con la virgola. Zero vuol dire «da definire»: il prodotto resta in catalogo ma
        non si può comprare. Il prezzo vale da subito, anche per chi ha la pagina già aperta.
      </p>

      {missing > 0 && (
        <p className={s.note}>
          {missing} {missing === 1 ? "prezzo è" : "prezzi sono"} ancora a zero.
        </p>
      )}

      <div className={s.box}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>Prodotto</th>
              <th>Variante</th>
              <th>Tipo</th>
              <th>SKU</th>
              <th style={{ textAlign: "right" }}>Prezzo (€)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.sku}>
                <td>
                  {row.name}
                  {row.status !== "listed" && (
                    <>
                      {" "}
                      <span className={`${s.pill} ${s.pillQuiet}`}>{row.status}</span>
                    </>
                  )}
                </td>
                <td className={s.dim}>{row.variantName}</td>
                <td className={s.dim}>{KIND[row.kind] ?? row.kind}</td>
                <td className={s.mono}>{row.sku}</td>
                <td>
                  <form action={updatePriceAction} className={s.rowForm} style={{ justifyContent: "flex-end" }}>
                    <input type="hidden" name="sku" value={row.sku} />
                    <label className="sr-only" htmlFor={`p-${row.sku}`}>
                      Prezzo di {row.name}
                    </label>
                    <input
                      id={`p-${row.sku}`}
                      className={s.price}
                      name="price"
                      inputMode="decimal"
                      defaultValue={euroInput(row.priceCents)}
                      aria-invalid={row.priceCents === 0 ? true : undefined}
                    />
                    <button className={`${s.btn} ${s.btnQuiet}`} type="submit">
                      Salva
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
