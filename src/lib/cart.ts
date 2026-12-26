import "server-only";

import { cookies } from "next/headers";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { product, productTranslation, variant } from "@/db/schema";
import type { Locale } from "@/i18n/routing";

const COOKIE = "tornova_cart";
const MAX_LINES = 20;
const MAX_QTY = 99;

/** Nel cookie stanno solo SKU e quantità. Mai i prezzi: quelli sono del server. */
type CartCookie = { sku: string; qty: number }[];

export type CartLine = {
  sku: string;
  qty: number;
  name: string;
  variantName: string;
  productSlug: string;
  kind: "software" | "board" | "hardware" | "bundle";
  unitPriceCents: number;
  lineCents: number;
  /** true se il prezzo non è ancora stato deciso: non si può pagare. */
  priceMissing: boolean;
  boardEntitlement: string | null;
};

export type Cart = {
  lines: CartLine[];
  netCents: number;
  count: number;
  /** Qualche riga non ha prezzo: il checkout resta chiuso. */
  blocked: boolean;
  /** true se ci sono beni fisici: servono indirizzo e spedizione. */
  needsShipping: boolean;
};

function parse(raw: string | undefined): CartCookie {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (l): l is { sku: string; qty: number } =>
          typeof l === "object" &&
          l !== null &&
          typeof (l as { sku: unknown }).sku === "string" &&
          Number.isInteger((l as { qty: unknown }).qty),
      )
      .map((l) => ({ sku: l.sku.slice(0, 64), qty: Math.min(Math.max(l.qty, 1), MAX_QTY) }))
      .slice(0, MAX_LINES);
  } catch {
    return [];
  }
}

async function read(): Promise<CartCookie> {
  const store = await cookies();
  return parse(store.get(COOKIE)?.value);
}

async function write(lines: CartCookie) {
  const store = await cookies();
  if (lines.length === 0) {
    store.delete(COOKIE);
    return;
  }
  store.set(COOKIE, JSON.stringify(lines), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

/**
 * Il carrello come lo vede il server: le quantità vengono dal cookie, tutto il
 * resto — nomi, prezzi, diritti — si rilegge dal database a ogni richiesta.
 */
export async function getCart(locale: Locale): Promise<Cart> {
  const cookieLines = await read();
  if (cookieLines.length === 0) {
    return { lines: [], netCents: 0, count: 0, blocked: false, needsShipping: false };
  }

  const rows = await db
    .select({
      sku: variant.sku,
      variantName: variant.name,
      priceCents: variant.priceCents,
      boardEntitlement: variant.boardEntitlement,
      active: variant.active,
      productSlug: product.slug,
      kind: product.kind,
      name: productTranslation.name,
    })
    .from(variant)
    .innerJoin(product, eq(product.id, variant.productId))
    .innerJoin(
      productTranslation,
      and(eq(productTranslation.productId, product.id), eq(productTranslation.locale, locale)),
    )
    .where(
      and(
        inArray(
          variant.sku,
          cookieLines.map((l) => l.sku),
        ),
        eq(variant.active, true),
      ),
    );

  const bySku = new Map(rows.map((r) => [r.sku, r]));
  const lines: CartLine[] = [];

  for (const line of cookieLines) {
    const row = bySku.get(line.sku);
    if (!row) continue; // sparito dal catalogo: la riga cade
    lines.push({
      sku: row.sku,
      qty: line.qty,
      name: row.name,
      variantName: row.variantName,
      productSlug: row.productSlug,
      kind: row.kind as CartLine["kind"],
      unitPriceCents: row.priceCents,
      lineCents: row.priceCents * line.qty,
      priceMissing: row.priceCents === 0,
      boardEntitlement: row.boardEntitlement,
    });
  }

  return {
    lines,
    netCents: lines.reduce((sum, l) => sum + l.lineCents, 0),
    count: lines.reduce((sum, l) => sum + l.qty, 0),
    blocked: lines.length === 0 || lines.some((l) => l.priceMissing),
    needsShipping: lines.some((l) => l.kind === "hardware"),
  };
}

export async function addToCart(sku: string, qty = 1) {
  const lines = await read();
  const found = lines.find((l) => l.sku === sku);
  if (found) {
    found.qty = Math.min(found.qty + qty, MAX_QTY);
  } else {
    if (lines.length >= MAX_LINES) return;
    lines.push({ sku, qty: Math.min(Math.max(qty, 1), MAX_QTY) });
  }
  await write(lines);
}

export async function setQuantity(sku: string, qty: number) {
  const lines = await read();
  const next =
    qty <= 0
      ? lines.filter((l) => l.sku !== sku)
      : lines.map((l) => (l.sku === sku ? { ...l, qty: Math.min(qty, MAX_QTY) } : l));
  await write(next);
}

export async function removeFromCart(sku: string) {
  await setQuantity(sku, 0);
}

export async function clearCart() {
  await write([]);
}
