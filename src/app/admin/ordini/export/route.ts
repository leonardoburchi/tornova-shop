import { desc, inArray } from "drizzle-orm";
import { db } from "@/db";
import { order, orderLine } from "@/db/schema";
import { requireStaff } from "@/lib/admin";

export const dynamic = "force-dynamic";

/** Una riga per riga d'ordine: è il formato che si dà in pasto al gestionale. */
const HEADERS = [
  "numero",
  "data",
  "stato",
  "email",
  "ragione_sociale",
  "nome",
  "partita_iva",
  "codice_fiscale",
  "codice_sdi",
  "pec",
  "indirizzo",
  "cap",
  "citta",
  "provincia",
  "paese",
  "regime_iva",
  "causale_iva",
  "descrizione",
  "quantita",
  "prezzo_unitario",
  "aliquota",
  "imponibile_ordine",
  "iva_ordine",
  "totale_ordine",
  "numero_fattura",
];

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  // Escape in stile RFC 4180: le virgolette si raddoppiano.
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET() {
  await requireStaff();

  const orders = await db.select().from(order).orderBy(desc(order.createdAt)).limit(2000);
  const lines = orders.length
    ? await db
        .select()
        .from(orderLine)
        .where(
          inArray(
            orderLine.orderId,
            orders.map((o) => o.id),
          ),
        )
    : [];

  const byOrder = new Map<string, typeof lines>();
  for (const line of lines) {
    const list = byOrder.get(line.orderId) ?? [];
    list.push(line);
    byOrder.set(line.orderId, list);
  }

  const rows: string[] = [HEADERS.join(";")];

  for (const o of orders) {
    const b = (o.billing ?? {}) as Record<string, string | null>;
    for (const line of byOrder.get(o.id) ?? []) {
      rows.push(
        [
          o.number,
          o.createdAt?.toISOString().slice(0, 10),
          o.status,
          o.email,
          b.company,
          b.name,
          b.vatNumber,
          b.taxCode,
          b.sdiCode,
          b.pec,
          b.street,
          b.zip,
          b.city,
          b.province,
          b.country,
          o.vatMode,
          o.vatNote,
          line.description,
          line.quantity,
          (line.unitPriceCents / 100).toFixed(2).replace(".", ","),
          `${(line.vatRate / 100).toFixed(2).replace(".", ",")}%`,
          (o.subtotalCents / 100).toFixed(2).replace(".", ","),
          (o.vatCents / 100).toFixed(2).replace(".", ","),
          (o.totalCents / 100).toFixed(2).replace(".", ","),
          o.invoiceNumber,
        ]
          .map(csvCell)
          .join(";"),
      );
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  // BOM davanti: senza, Excel in italiano sbaglia gli accenti.
  const body = `﻿${rows.join("\r\n")}\r\n`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="tornova-ordini-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
