import "server-only";

import { randomUUID } from "node:crypto";
import { and, asc, eq, gt, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { job, license, licenseEvent, order, orderLine, user, variant } from "@/db/schema";
import { sendMail } from "./email";
import {
  boardGrantedMail,
  licenseExpiringMail,
  licenseIssuedMail,
  orderPaidMail,
} from "./emails";
import { createLicense, createKeygenUser, grantEntitlement } from "./keygen";

const MAX_ATTEMPTS = 5;

/** Attese crescenti fra un tentativo e l'altro: 1, 5, 15, 60 minuti. */
const BACKOFF_MINUTES = [1, 5, 15, 60, 240];

type Payload = { orderId: string; orderLineId: string };

/**
 * La coda. Ogni lavoro è una cosa che deve succedere dopo un pagamento e che
 * dipende da un servizio esterno: se Keygen non risponde si riprova, perché
 * il cliente ha già pagato.
 */
export async function runPendingJobs(limit = 10): Promise<{ done: number; failed: number }> {
  const now = new Date();
  const queued = await db
    .select()
    .from(job)
    .where(and(eq(job.status, "queued"), lte(job.runAfter, now)))
    .orderBy(asc(job.runAfter))
    .limit(limit);

  let done = 0;
  let failed = 0;

  for (const item of queued) {
    // Presa in carico: se due processi girano insieme, solo uno la ottiene.
    const claimed = await db
      .update(job)
      .set({ status: "running", attempts: item.attempts + 1 })
      .where(and(eq(job.id, item.id), eq(job.status, "queued")));
    if (!claimed) continue;

    try {
      await runOne(item.type, item.payload as Payload);
      await db.update(job).set({ status: "done", lastError: null }).where(eq(job.id, item.id));
      done += 1;
    } catch (err) {
      const attempts = item.attempts + 1;
      const message = err instanceof Error ? err.message : String(err);
      const giveUp = attempts >= MAX_ATTEMPTS;
      const wait = BACKOFF_MINUTES[Math.min(attempts - 1, BACKOFF_MINUTES.length - 1)];
      await db
        .update(job)
        .set({
          status: giveUp ? "failed" : "queued",
          lastError: message.slice(0, 2000),
          runAfter: new Date(Date.now() + wait * 60_000),
        })
        .where(eq(job.id, item.id));
      failed += 1;
      console.error(`job ${item.type} ${item.id} (tentativo ${attempts}): ${message}`);
    }
  }

  return { done, failed };
}

async function runOne(type: string, payload: Payload) {
  switch (type) {
    case "order_email":
      return sendOrderEmail(payload);
    case "issue_license":
      return issueLicense(payload);
    case "grant_board":
      return grantBoard(payload);
    case "license_expiring":
      return sendExpiryReminder(payload as unknown as ReminderPayload);
    default:
      throw new Error(`Tipo di lavoro sconosciuto: ${type}`);
  }
}

/** La conferma dell'ordine: non dipende da Keygen, quindi parte comunque. */
async function sendOrderEmail(payload: Payload) {
  const [ord] = await db.select().from(order).where(eq(order.id, payload.orderId)).limit(1);
  if (!ord) throw new Error(`Ordine ${payload.orderId} non trovato.`);

  const lines = await db.select().from(orderLine).where(eq(orderLine.orderId, ord.id));

  await sendMail(
    orderPaidMail({
      to: ord.email,
      locale: ord.locale,
      orderNumber: ord.number,
      lines: lines.map((l) => ({ description: l.description, quantity: l.quantity })),
      netCents: ord.subtotalCents,
      vatCents: ord.vatCents,
      totalCents: ord.totalCents,
      vatNote: ord.vatNote,
      hasLicences: lines.some((l) => l.kind === "software" || l.kind === "board"),
    }),
  );
}

async function loadLine(payload: Payload) {
  const [line] = await db
    .select()
    .from(orderLine)
    .where(eq(orderLine.id, payload.orderLineId))
    .limit(1);
  if (!line) throw new Error(`Riga d'ordine ${payload.orderLineId} non trovata.`);

  const [ord] = await db.select().from(order).where(eq(order.id, payload.orderId)).limit(1);
  if (!ord) throw new Error(`Ordine ${payload.orderId} non trovato.`);

  const [vrow] = line.variantId
    ? await db.select().from(variant).where(eq(variant.id, line.variantId)).limit(1)
    : [];

  return { line, ord, variant: vrow ?? null };
}

/** L'utente sul server licenze: si crea al primo acquisto se non c'è. */
async function keygenUserFor(email: string, userId: string | null): Promise<string | undefined> {
  if (!userId) return undefined;
  const [row] = await db.select().from(user).where(eq(user.id, userId)).limit(1);
  if (!row) return undefined;
  if (row.keygenUserId) return row.keygenUserId;

  const keygenUserId = await createKeygenUser({ email });
  await db.update(user).set({ keygenUserId }).where(eq(user.id, userId));
  return keygenUserId;
}

/** Acquisto di un software: nasce una licenza nuova con la sua scadenza. */
async function issueLicense(payload: Payload) {
  const { line, ord, variant: v } = await loadLine(payload);

  /* Se la licenza per questa riga esiste già, il lavoro è stato ritentato dopo
     che Keygen aveva risposto: si rimanda solo la mail, non si rilascia una
     seconda licenza. La chiave intera non ce l'abbiamo più — sta solo su
     Keygen e nel primo messaggio — quindi qui non si riscrive. */
  const [already] = await db
    .select()
    .from(license)
    .where(eq(license.orderLineId, line.id))
    .limit(1);
  if (already) return;

  if (!v) throw new Error("La riga non ha una variante: impossibile sapere quale licenza.");
  if (!v.keygenPolicyId) {
    throw new Error(
      `La variante ${v.sku} non ha keygenPolicyId: va scritta la policy di Keygen prima di vendere.`,
    );
  }

  const months = v.durationMonths ?? 12;
  const expiry = new Date();
  expiry.setMonth(expiry.getMonth() + months);

  const keygenUserId = await keygenUserFor(ord.email, ord.userId);

  const created = await createLicense({
    policyId: v.keygenPolicyId,
    keygenUserId,
    expiresAt: expiry,
    name: `${ord.number} · ${line.description}`,
    metadata: { orderId: ord.id, orderNumber: ord.number, sku: v.sku },
  });

  const entitlements = (v.entitlements ?? []) as string[];
  for (const code of entitlements) {
    await grantEntitlement(created.id, code);
  }

  const key = String(created.attributes.key ?? "");
  const licenseId = randomUUID();

  await db.insert(license).values({
    id: licenseId,
    userId: ord.userId,
    orderLineId: line.id,
    keygenLicenseId: created.id,
    keyMasked: key ? `${key.slice(0, 6)}…${key.slice(-4)}` : null,
    productName: line.description,
    keygenPolicyId: v.keygenPolicyId,
    status: "active",
    expiresAt: expiry,
    entitlements,
    syncedAt: new Date(),
  });

  await db.insert(licenseEvent).values({
    id: randomUUID(),
    licenseId,
    type: "created",
    orderId: ord.id,
    actor: "system",
    payload: { keygenLicenseId: created.id, entitlements },
  });

  /* La chiave intera esiste solo qui, in memoria: nel database ne teniamo le
     ultime cifre, e su Keygen resta la copia buona. Quindi la mail parte
     adesso, non in un lavoro a parte. */
  if (!key) {
    throw new Error("Keygen non ha restituito la chiave: licenza creata ma non consegnabile.");
  }

  await sendMail(
    licenseIssuedMail({
      to: ord.email,
      locale: ord.locale,
      productName: line.description,
      key,
      expiresAt: expiry,
      orderNumber: ord.number,
    }),
  );
}

/** Acquisto di un tabellone: il diritto va su una licenza che il cliente ha già. */
async function grantBoard(payload: Payload) {
  const { line, ord } = await loadLine(payload);
  const meta = (line.meta ?? {}) as { boardEntitlement?: string };
  const code = meta.boardEntitlement;
  if (!code) throw new Error("La riga non porta il diritto del tabellone.");

  const target = line.targetLicenseId
    ? await db.select().from(license).where(eq(license.id, line.targetLicenseId)).limit(1)
    : ord.userId
      ? await db
          .select()
          .from(license)
          .where(and(eq(license.userId, ord.userId), inArray(license.status, ["active", "expiring"])))
          .limit(1)
      : [];

  const found = target[0];
  if (!found) {
    throw new Error(
      "Nessuna licenza a cui assegnare il tabellone: il cliente la sceglie dall'area clienti.",
    );
  }

  const had = ((found.entitlements as string[] | null) ?? []).includes(code);

  // Assegnare due volte lo stesso diritto fa errore su Keygen: se c'è già,
  // il lavoro è stato ritentato e resta solo la mail da mandare.
  if (!had) {
    await grantEntitlement(found.keygenLicenseId, code);

    const entitlements = new Set([...((found.entitlements as string[] | null) ?? []), code]);
    await db
      .update(license)
      .set({ entitlements: [...entitlements], syncedAt: new Date() })
      .where(eq(license.id, found.id));

    await db.insert(licenseEvent).values({
      id: randomUUID(),
      licenseId: found.id,
      type: "entitlement_granted",
      orderId: ord.id,
      actor: "system",
      payload: { entitlement: code },
    });
  }

  await sendMail(
    boardGrantedMail({
      to: ord.email,
      locale: ord.locale,
      boardName: line.description,
      keyMasked: found.keyMasked,
      orderNumber: ord.number,
    }),
  );
}

/* ------------------------------------------------------------------ */
/* Promemoria di scadenza                                              */
/* ------------------------------------------------------------------ */

type ReminderPayload = { licenseId: string; days: number };

/** Quanti giorni prima si avvisa, dal più lontano al più vicino. */
export const REMINDER_DAYS = [30, 7, 1];

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Mette in coda i promemoria dovuti oggi. Si chiama una volta al giorno dalla
 * rotta /api/cron/reminders.
 *
 * Un promemoria già mandato lascia un evento sulla licenza: è quello che
 * impedisce di scrivere due volte alla stessa persona per la stessa scadenza.
 */
export async function queueExpiryReminders(): Promise<{ queued: number }> {
  const now = new Date();
  let queued = 0;

  for (const [i, days] of REMINDER_DAYS.entries()) {
    /* Finestre che non si sovrappongono: il riquadro dei 30 giorni parte dove
       finisce quello dei 7. Senza, una licenza che scade fra cinque giorni
       farebbe partire due messaggi insieme. */
    const upper = new Date(now.getTime() + days * DAY_MS);
    const nextSmaller = REMINDER_DAYS[i + 1];
    const lower = nextSmaller ? new Date(now.getTime() + nextSmaller * DAY_MS) : now;

    const due = await db
      .select()
      .from(license)
      .where(
        and(
          inArray(license.status, ["active", "expiring"]),
          gt(license.expiresAt, lower),
          lte(license.expiresAt, upper),
        ),
      );

    for (const lic of due) {
      const [sent] = await db
        .select({ id: licenseEvent.id })
        .from(licenseEvent)
        .where(
          and(
            eq(licenseEvent.licenseId, lic.id),
            eq(licenseEvent.type, "note"),
            sql`json_extract(${licenseEvent.payload}, '$.reminder') = ${days}`,
            sql`json_unquote(json_extract(${licenseEvent.payload}, '$.expiry')) = ${lic.expiresAt?.toISOString() ?? ""}`,
          ),
        )
        .limit(1);
      if (sent) continue;

      await db.insert(job).values({
        id: randomUUID(),
        type: "license_expiring",
        payload: { licenseId: lic.id, days },
      });
      queued += 1;
    }
  }

  return { queued };
}

async function sendExpiryReminder(payload: ReminderPayload) {
  const [lic] = await db.select().from(license).where(eq(license.id, payload.licenseId)).limit(1);
  if (!lic) throw new Error(`Licenza ${payload.licenseId} non trovata.`);
  if (!lic.expiresAt) throw new Error("La licenza non ha una scadenza.");

  const [owner] = lic.userId
    ? await db.select().from(user).where(eq(user.id, lic.userId)).limit(1)
    : [];
  if (!owner) throw new Error("La licenza non è legata a un account: nessun indirizzo a cui scrivere.");

  await sendMail(
    licenseExpiringMail({
      to: owner.email,
      locale: owner.locale,
      productName: lic.productName,
      keyMasked: lic.keyMasked,
      expiresAt: lic.expiresAt,
      days: payload.days,
    }),
  );

  // Il segno che impedisce il secondo messaggio per questa stessa scadenza.
  await db.insert(licenseEvent).values({
    id: randomUUID(),
    licenseId: lic.id,
    type: "note",
    actor: "system",
    payload: { reminder: payload.days, expiry: lic.expiresAt.toISOString() },
  });
}
