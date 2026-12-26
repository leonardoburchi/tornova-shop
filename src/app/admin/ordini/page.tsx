import Link from "next/link";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { order } from "@/db/schema";
import { euro, when } from "@/lib/format";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ordini" };

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: "In attesa", cls: "pillQuiet" },
  paid: { label: "Pagato", cls: "pillLive" },
  fulfilled: { label: "Completato", cls: "pillLive" },
  shipped: { label: "Spedito", cls: "pillLive" },
  cancelled: { label: "Annullato", cls: "pillAlert" },
  refunded: { label: "Rimborsato", cls: "pillAlert" },
};

const VAT: Record<string, string> = {
  it: "IVA italiana",
  oss: "OSS",
  reverse_charge: "Inversione contabile",
  export: "Non imponibile",
};

export default async function OrdersPage() {
  const orders = await db.select().from(order).orderBy(desc(order.createdAt)).limit(200);

  return (
    <>
      <h1 className={s.h1}>Ordini</h1>
      <p className={s.lede}>
        Gli ultimi 200. L&apos;esportazione contiene tutto quello che serve per emettere le
        fatture: ragione sociale, partita IVA, codice destinatario, imponibile, aliquota e la
        causale del regime.
      </p>

      <div className={s.toolbar}>
        <a className={s.btn} href="/admin/ordini/export">
          Esporta CSV per le fatture
        </a>
      </div>

      {orders.length === 0 ? (
        <p className={s.note}>Nessun ordine, per ora.</p>
      ) : (
        <div className={s.box}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Numero</th>
                <th>Data</th>
                <th>Cliente</th>
                <th>Regime</th>
                <th>Stato</th>
                <th className={s.num}>Imponibile</th>
                <th className={s.num}>IVA</th>
                <th className={s.num}>Totale</th>
                <th>Fattura</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const billing = o.billing as { name?: string; company?: string } | null;
                const status = STATUS[o.status] ?? STATUS.pending;
                return (
                  <tr key={o.id}>
                    <td className={s.mono}>{o.number}</td>
                    <td className={s.mono}>{when(o.createdAt)}</td>
                    <td>
                      {billing?.company || billing?.name || o.email}
                      <div className={s.dim} style={{ fontSize: 12 }}>
                        {o.email}
                      </div>
                    </td>
                    <td className={s.dim}>{VAT[o.vatMode] ?? o.vatMode}</td>
                    <td>
                      <span className={`${s.pill} ${s[status.cls]}`}>{status.label}</span>
                    </td>
                    <td className={s.num}>{euro(o.subtotalCents)}</td>
                    <td className={s.num}>{euro(o.vatCents)}</td>
                    <td className={s.num}>{euro(o.totalCents)}</td>
                    <td className={s.mono}>{o.invoiceNumber ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className={s.lede} style={{ marginTop: "var(--s-6)" }}>
        Le fatture le emette il gestionale: qui si tiene traccia del numero una volta fatta.{" "}
        <Link href="/admin">Torna al cruscotto</Link>
      </p>
    </>
  );
}
