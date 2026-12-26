import "server-only";

import { randomUUID } from "node:crypto";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { job, order, orderLine, variant } from "@/db/schema";
import type { Cart } from "./cart";
import { decideVat, vatOn, type VatDecision } from "./vat";
import type { Locale } from "@/i18n/routing";

export type Billing = {
  name: string;
  email: string;
  company?: string | null;
  vatNumber?: string | null;
  taxCode?: string | null;
  sdiCode?: string | null;
  pec?: string | null;
  street: string;
  city: string;
  zip: string;
  province?: string | null;
  country: string;
  phone?: string | null;
};

export type OrderTotals = {
  netCents: number;
  vatCents: number;
  totalCents: number;
  vat: VatDecision;
};

export function totalsFor(cart: Cart, vat: VatDecision): OrderTotals {
  const netCents = cart.netCents;
  const vatCents = vatOn(netCents, vat.rate);
  return { netCents, vatCents, totalCents: netCents + vatCents, vat };
}

/**
 * Numero d'ordine progressivo per anno: TN-2026-000042.
 *
 * Il conteggio può correre con un altro ordine nello stesso istante; finché
 * gli ordini sono pochi va bene, e il numero di fattura resta quello del
 * gestionale. Quando servirà, qui ci va una tabella di contatori con lock.
 */
async function nextOrderNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const start = new Date(year, 0, 1);
  const [row] = await db
    .select({ n: sql<number>`count(*)` })
    .from(order)
    .where(gte(order.createdAt, start));
  const n = Number(row?.n ?? 0) + 1;
  return `TN-${year}-${String(n).padStart(6, "0")}`;
}

/**
 * Crea l'ordine in stato `pending`. Le righe portano il prezzo congelato: da
 * qui in poi un cambio di listino non tocca più questo ordine.
 */
export async function createPendingOrder(input: {
  cart: Cart;
  billing: Billing;
  locale: Locale;
  userId?: string | null;
  vatValid?: boolean | null;
}): Promise<{ id: string; number: string; totals: OrderTotals }> {
  const vat = decideVat({
    country: input.billing.country,
    vatNumber: input.billing.vatNumber,
    vatValid: input.vatValid,
  });
  const totals = totalsFor(input.cart, vat);

  const id = randomUUID();
  const number = await nextOrderNumber();

  await db.insert(order).values({
    id,
    number,
    userId: input.userId ?? null,
    email: input.billing.email,
    locale: input.locale,
    status: "pending",
    subtotalCents: totals.netCents,
    vatCents: totals.vatCents,
    totalCents: totals.totalCents,
    vatMode: vat.mode,
    vatNote: vat.note,
    billing: input.billing,
    notes: vat.needsReview ? "Partita IVA da verificare a mano." : null,
  });

  const skus = input.cart.lines.map((l) => l.sku);
  const variants = skus.length
    ? await db.select().from(variant).where(sql`${variant.sku} in ${skus}`)
    : [];
  const variantBySku = new Map(variants.map((v) => [v.sku, v]));

  await db.insert(orderLine).values(
    input.cart.lines.map((line) => ({
      id: randomUUID(),
      orderId: id,
      variantId: variantBySku.get(line.sku)?.id ?? null,
      kind: line.kind,
      description: `${line.name} — ${line.variantName}`,
      quantity: line.qty,
      unitPriceCents: line.unitPriceCents,
      vatRate: vat.rate,
      meta: { sku: line.sku, boardEntitlement: line.boardEntitlement },
    })),
  );

  return { id, number, totals };
}

/**
 * Pagamento arrivato: l'ordine passa a `paid` e il lavoro vero — rilasciare
 * le licenze, assegnare i diritti dei tabelloni — finisce in coda.
 *
 * In coda e non qui, perché se Keygen non risponde il cliente ha già pagato:
 * il lavoro si ritenta, non si perde.
 */
export async function markPaidAndEnqueue(orderId: string): Promise<void> {
  const [found] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);
  if (!found) throw new Error(`Ordine ${orderId} non trovato.`);
  if (found.status !== "pending") return; // già lavorato: non si fa due volte

  await db.update(order).set({ status: "paid" }).where(eq(order.id, orderId));

  const lines = await db.select().from(orderLine).where(eq(orderLine.orderId, orderId));

  const jobs = [
    // Prima la conferma: arriva anche se il resto va storto.
    { id: randomUUID(), type: "order_email", payload: { orderId, orderLineId: "" } },
    ...lines
      .filter((l) => l.kind === "software" || l.kind === "board")
      .map((l) => ({
        id: randomUUID(),
        type: l.kind === "software" ? "issue_license" : "grant_board",
        payload: { orderId, orderLineId: l.id },
      })),
  ];

  await db.insert(job).values(jobs);
}

export async function getOrderByNumber(number: string) {
  const [found] = await db.select().from(order).where(eq(order.number, number)).limit(1);
  if (!found) return null;
  const lines = await db.select().from(orderLine).where(eq(orderLine.orderId, found.id));
  return { ...found, lines };
}

export async function getOrderByStripeSession(sessionId: string) {
  const [found] = await db
    .select()
    .from(order)
    .where(and(eq(order.stripeSessionId, sessionId)))
    .limit(1);
  return found ?? null;
}
