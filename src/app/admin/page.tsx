import Link from "next/link";
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { job, license, order, variant } from "@/db/schema";
import { euro } from "@/lib/format";
import s from "./admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const in30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const [[paidThisMonth], [ordersToFulfil], [pricesMissing], [failedJobs], [expiring]] =
    await Promise.all([
      db
        .select({ total: sql<number>`coalesce(sum(${order.totalCents}), 0)`, n: sql<number>`count(*)` })
        .from(order)
        .where(and(inArray(order.status, ["paid", "fulfilled", "shipped"]), gte(order.createdAt, monthStart))),
      db
        .select({ n: sql<number>`count(*)` })
        .from(order)
        .where(eq(order.status, "paid")),
      db
        .select({ n: sql<number>`count(*)` })
        .from(variant)
        .where(and(eq(variant.active, true), eq(variant.priceCents, 0))),
      db.select({ n: sql<number>`count(*)` }).from(job).where(inArray(job.status, ["failed", "queued"])),
      db
        .select({ n: sql<number>`count(*)` })
        .from(license)
        .where(and(eq(license.status, "active"), sql`${license.expiresAt} <= ${in30}`)),
    ]);

  const missing = Number(pricesMissing?.n ?? 0);
  const jobs = Number(failedJobs?.n ?? 0);

  return (
    <>
      <h1 className={s.h1}>Cruscotto</h1>
      <p className={s.lede}>
        Come va il mese, e le cose che aspettano qualcuno. I numeri sono quelli del database:
        niente arriva da fuori.
      </p>

      <div className={s.tiles}>
        <div className={s.tile} style={{ ["--rail" as string]: "var(--q-green)" }}>
          <div className={s.tileLabel}>Incassato questo mese</div>
          <div className={s.tileValue}>{euro(Number(paidThisMonth?.total ?? 0))}</div>
          <div className={s.tileNote}>{Number(paidThisMonth?.n ?? 0)} ordini</div>
        </div>

        <div className={s.tile} style={{ ["--rail" as string]: "var(--q-blue)" }}>
          <div className={s.tileLabel}>Da evadere</div>
          <div className={s.tileValue}>{Number(ordersToFulfil?.n ?? 0)}</div>
          <div className={s.tileNote}>pagati, non ancora completati</div>
        </div>

        <div className={s.tile} style={{ ["--rail" as string]: missing ? "var(--q-amber)" : "transparent" }}>
          <div className={s.tileLabel}>Prezzi da definire</div>
          <div className={s.tileValue}>{missing}</div>
          <div className={s.tileNote}>
            {missing > 0 ? <Link href="/admin/prezzi">mettili ora</Link> : "nessuno"}
          </div>
        </div>

        <div className={s.tile} style={{ ["--rail" as string]: jobs ? "var(--q-coral)" : "transparent" }}>
          <div className={s.tileLabel}>Lavori in sospeso</div>
          <div className={s.tileValue}>{jobs}</div>
          <div className={s.tileNote}>
            {jobs > 0 ? <Link href="/admin/coda">guarda la coda</Link> : "coda pulita"}
          </div>
        </div>

        <div className={s.tile} style={{ ["--rail" as string]: "var(--q-amber)" }}>
          <div className={s.tileLabel}>Licenze in scadenza</div>
          <div className={s.tileValue}>{Number(expiring?.n ?? 0)}</div>
          <div className={s.tileNote}>nei prossimi 30 giorni</div>
        </div>
      </div>

      {missing > 0 && (
        <p className={s.note}>
          Finché un prezzo è a zero il prodotto resta in catalogo ma lo shop scrive «prezzo da
          definire» e il carrello non lascia concludere l&apos;ordine.
        </p>
      )}
    </>
  );
}
