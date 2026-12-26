import "server-only";

import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { product, productTranslation, variant } from "@/db/schema";
import type { Locale } from "@/i18n/routing";

export type ProductKind = "software" | "board" | "hardware" | "bundle";

export type CatalogItem = {
  slug: string;
  kind: ProductKind;
  collection: string | null;
  name: string;
  tagline: string | null;
  shortDescription: string | null;
  /** Il prezzo più basso fra le varianti attive. 0 = ancora da definire. */
  fromCents: number;
  currency: string;
  variantCount: number;
};

export type ProductVariant = {
  sku: string;
  name: string;
  priceCents: number;
  currency: string;
  entitlements: string[] | null;
  boardEntitlement: string | null;
  durationMonths: number | null;
};

export type ProductDetail = CatalogItem & {
  description: string | null;
  highlights: string[] | null;
  faq: { question: string; answer: string }[] | null;
  seoTitle: string | null;
  seoDescription: string | null;
  boardId: string | null;
  variants: ProductVariant[];
};

/** Solo i prodotti in catalogo: `hidden` sono i su misura, `draft` i non pronti. */
export async function listProducts(kind: ProductKind, locale: Locale): Promise<CatalogItem[]> {
  const rows = await db
    .select({
      slug: product.slug,
      kind: product.kind,
      collection: product.collection,
      sort: product.sort,
      name: productTranslation.name,
      tagline: productTranslation.tagline,
      shortDescription: productTranslation.shortDescription,
      priceCents: variant.priceCents,
      currency: variant.currency,
    })
    .from(product)
    .innerJoin(
      productTranslation,
      and(eq(productTranslation.productId, product.id), eq(productTranslation.locale, locale)),
    )
    .leftJoin(variant, and(eq(variant.productId, product.id), eq(variant.active, true)))
    .where(and(eq(product.kind, kind), eq(product.status, "listed")))
    .orderBy(asc(product.sort));

  const bySlug = new Map<string, CatalogItem>();
  for (const row of rows) {
    const found = bySlug.get(row.slug);
    if (!found) {
      bySlug.set(row.slug, {
        slug: row.slug,
        kind: row.kind as ProductKind,
        collection: row.collection,
        name: row.name,
        tagline: row.tagline,
        shortDescription: row.shortDescription,
        fromCents: row.priceCents ?? 0,
        currency: row.currency ?? "EUR",
        variantCount: row.priceCents === null ? 0 : 1,
      });
      continue;
    }
    if (row.priceCents !== null) {
      found.variantCount += 1;
      // 0 vuol dire "da definire": non deve vincere come prezzo minimo.
      if (found.fromCents === 0 || (row.priceCents > 0 && row.priceCents < found.fromCents)) {
        found.fromCents = row.priceCents;
      }
    }
  }
  return [...bySlug.values()];
}

export async function getProduct(slug: string, locale: Locale): Promise<ProductDetail | null> {
  const [row] = await db
    .select({
      id: product.id,
      slug: product.slug,
      kind: product.kind,
      collection: product.collection,
      status: product.status,
      name: productTranslation.name,
      tagline: productTranslation.tagline,
      shortDescription: productTranslation.shortDescription,
      description: productTranslation.description,
      highlights: productTranslation.highlights,
      faq: productTranslation.faq,
      seoTitle: productTranslation.seoTitle,
      seoDescription: productTranslation.seoDescription,
    })
    .from(product)
    .innerJoin(
      productTranslation,
      and(eq(productTranslation.productId, product.id), eq(productTranslation.locale, locale)),
    )
    .where(and(eq(product.slug, slug), inArray(product.status, ["listed", "hidden"])))
    .limit(1);

  if (!row) return null;

  const variants = await db
    .select({
      sku: variant.sku,
      name: variant.name,
      priceCents: variant.priceCents,
      currency: variant.currency,
      entitlements: variant.entitlements,
      boardEntitlement: variant.boardEntitlement,
      durationMonths: variant.durationMonths,
      boardId: variant.boardId,
    })
    .from(variant)
    .where(and(eq(variant.productId, row.id), eq(variant.active, true)));

  const prices = variants.map((v) => v.priceCents).filter((p) => p > 0);

  return {
    slug: row.slug,
    kind: row.kind as ProductKind,
    collection: row.collection,
    name: row.name,
    tagline: row.tagline,
    shortDescription: row.shortDescription,
    description: row.description,
    highlights: row.highlights,
    faq: row.faq,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    boardId: variants.find((v) => v.boardId)?.boardId ?? null,
    fromCents: prices.length ? Math.min(...prices) : 0,
    currency: variants[0]?.currency ?? "EUR",
    variantCount: variants.length,
    variants: variants.map(({ boardId: _boardId, ...v }) => v),
  };
}

/** Gli slug dei tabelloni in catalogo: servono a generateStaticParams. */
export async function listBoardSlugs(): Promise<string[]> {
  const rows = await db
    .select({ slug: product.slug })
    .from(product)
    .where(and(eq(product.kind, "board"), eq(product.status, "listed")));
  return rows.map((r) => r.slug);
}
