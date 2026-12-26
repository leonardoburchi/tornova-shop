import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { job, order, orderLine } from "@/db/schema";
import { runPendingJobs } from "@/lib/jobs";
import { createPendingOrder, markPaidAndEnqueue } from "@/lib/orders";
import {
  boardGrantedMail,
  licenseExpiringMail,
  licenseIssuedMail,
  orderPaidMail,
} from "@/lib/emails";
import { decideVat, vatOn } from "@/lib/vat";
import { recordWebhookEvent } from "@/lib/webhooks";
import type { Cart } from "@/lib/cart";

export const dynamic = "force-dynamic";

/**
 * Autotest del percorso d'acquisto, solo in sviluppo.
 *
 * Non sostituisce i test veri: serve a provare le tre cose che non si possono
 * guardare a occhio — quale IVA esce, che un webhook ripetuto non lavori due
 * volte, e che un pagamento non rilasci due licenze.
 *
 *   curl http://localhost:3000/api/dev/selftest
 */
export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return new Response("Not found", { status: 404 });
  }

  const results: { name: string; ok: boolean; detail: string }[] = [];
  const check = (name: string, ok: boolean, detail: string) =>
    results.push({ name, ok, detail });

  /* ---------------- 1. IVA ---------------- */

  const cases = [
    { name: "Italia privato", in: { country: "IT" }, mode: "it", rate: 2200 },
    { name: "Italia azienda", in: { country: "IT", vatNumber: "IT01234567890", vatValid: true }, mode: "it", rate: 2200 },
    { name: "Germania azienda con P.IVA valida", in: { country: "DE", vatNumber: "DE123456789", vatValid: true }, mode: "reverse_charge", rate: 0 },
    { name: "Germania privato (sotto soglia OSS)", in: { country: "DE" }, mode: "it", rate: 2200 },
    { name: "Germania P.IVA non valida", in: { country: "DE", vatNumber: "DE000", vatValid: false }, mode: "it", rate: 2200 },
    { name: "Germania VIES muto", in: { country: "DE", vatNumber: "DE123456789", vatValid: null }, mode: "it", rate: 2200 },
    { name: "Svizzera", in: { country: "CH" }, mode: "export", rate: 0 },
    { name: "Stati Uniti", in: { country: "US" }, mode: "export", rate: 0 },
  ];

  for (const c of cases) {
    const got = decideVat(c.in);
    check(
      `IVA · ${c.name}`,
      got.mode === c.mode && got.rate === c.rate,
      `${got.mode} ${got.rate / 100}% — ${got.note}`,
    );
  }

  check("IVA · 22% su 249,00 €", vatOn(24900, 2200) === 5478, `${vatOn(24900, 2200)} centesimi`);
  check(
    "IVA · VIES muto segna l'ordine da controllare",
    decideVat({ country: "DE", vatNumber: "DE123456789", vatValid: null }).needsReview,
    "needsReview = true",
  );

  /* ---------------- 1b. testi delle email ---------------- */

  const key = "4F9A2C-8B1D04-77E3A1-0C5B29-41DD7E-02";
  const expiry = new Date("2027-11-08T00:00:00Z");

  for (const lang of ["it", "en"] as const) {
    const issued = licenseIssuedMail({
      to: "cliente@example.invalid",
      locale: lang,
      productName: "Basket Scoreboard",
      key,
      expiresAt: expiry,
      orderNumber: "TN-2026-000042",
    });
    check(
      `Email · chiave di licenza (${lang}) contiene la chiave intera`,
      issued.text.includes(key) && issued.subject.includes("Basket Scoreboard"),
      issued.subject,
    );

    const paid = orderPaidMail({
      to: "cliente@example.invalid",
      locale: lang,
      orderNumber: "TN-2026-000042",
      lines: [{ description: "Neon Future", quantity: 1 }],
      netCents: 4900,
      vatCents: 1078,
      totalCents: 5978,
      vatNote: "Italia: IVA 22%.",
      hasLicences: true,
    });
    check(
      `Email · conferma d'ordine (${lang}) porta numero e totale`,
      paid.text.includes("TN-2026-000042") && paid.text.includes(lang === "it" ? "59,78" : "59.78"),
      paid.subject,
    );

    const reminder = licenseExpiringMail({
      to: "cliente@example.invalid",
      locale: lang,
      productName: "LEDwall Manager",
      keyMasked: "4F9A2C…7E02",
      expiresAt: expiry,
      days: 7,
    });
    check(
      `Email · promemoria scadenza (${lang}) non contiene la chiave intera`,
      !reminder.text.includes(key) && reminder.text.includes("4F9A2C…7E02"),
      reminder.subject,
    );

    const board = boardGrantedMail({
      to: "cliente@example.invalid",
      locale: lang,
      boardName: "Neon Future",
      keyMasked: "4F9A2C…7E02",
      orderNumber: "TN-2026-000042",
    });
    check(
      `Email · tabellone assegnato (${lang})`,
      board.text.includes("Neon Future") && board.subject.includes("Neon Future"),
      board.subject,
    );
  }

  /* ---------------- 2. webhook ripetuto ---------------- */

  const eventId = `evt_selftest_${randomUUID()}`;
  const first = await recordWebhookEvent({
    provider: "stripe",
    eventId,
    type: "checkout.session.completed",
    payload: { selftest: true },
  });
  const second = await recordWebhookEvent({
    provider: "stripe",
    eventId,
    type: "checkout.session.completed",
    payload: { selftest: true },
  });
  check(
    "Webhook · lo stesso evento si lavora una volta sola",
    first === true && second === false,
    `primo ${first}, secondo ${second}`,
  );

  /* ---------------- 3. ordine e coda ---------------- */

  const cart: Cart = {
    lines: [
      {
        sku: "SELFTEST-SW",
        qty: 1,
        name: "Autotest",
        variantName: "Licenza annuale",
        productSlug: "selftest",
        kind: "software",
        unitPriceCents: 24900,
        lineCents: 24900,
        priceMissing: false,
        boardEntitlement: null,
      },
    ],
    netCents: 24900,
    count: 1,
    blocked: false,
    needsShipping: false,
  };

  const created = await createPendingOrder({
    cart,
    locale: "it",
    billing: {
      name: "Autotest",
      email: "selftest@example.invalid",
      street: "Via di prova 1",
      city: "Ferrara",
      zip: "44121",
      country: "IT",
    },
  });

  check(
    "Ordine · totale con IVA italiana",
    created.totals.totalCents === 24900 + 5478,
    `${created.number}: ${created.totals.netCents} + ${created.totals.vatCents} = ${created.totals.totalCents}`,
  );

  await markPaidAndEnqueue(created.id);
  const jobsAfterOne = (await db.select().from(job)).filter(
    (j) => (j.payload as { orderId?: string }).orderId === created.id,
  );

  // Secondo passaggio: è quello che fa Stripe quando ripete un evento.
  await markPaidAndEnqueue(created.id);
  const jobsAfterTwo = (await db.select().from(job)).filter(
    (j) => (j.payload as { orderId?: string }).orderId === created.id,
  );

  // Due lavori: la conferma d'ordine e il rilascio della licenza.
  check(
    "Pagamento · due volte non mette in coda due volte",
    jobsAfterOne.length === 2 && jobsAfterTwo.length === 2,
    `lavori in coda: ${jobsAfterOne.length} dopo il primo, ${jobsAfterTwo.length} dopo il secondo`,
  );

  const [paid] = await db.select().from(order).where(eq(order.id, created.id)).limit(1);
  check("Ordine · passa a pagato", paid?.status === "paid", `stato ${paid?.status}`);

  /* La coda gira davvero: senza policy di Keygen il lavoro deve fallire con
     un motivo leggibile, non in silenzio. */
  const run = await runPendingJobs(5);
  const ourJobs = (await db.select().from(job)).filter(
    (j) => (j.payload as { orderId?: string }).orderId === created.id,
  );
  const mailJob = ourJobs.find((j) => j.type === "order_email");
  const licenseJob = ourJobs.find((j) => j.type === "issue_license");

  check(
    "Coda · la conferma d'ordine parte anche senza Keygen",
    mailJob?.status === "done",
    `stato ${mailJob?.status}${mailJob?.lastError ? ` — ${mailJob.lastError}` : ""}`,
  );
  check(
    "Coda · il lavoro fallito spiega perché",
    Boolean(licenseJob?.lastError),
    licenseJob?.lastError ?? "nessun errore registrato",
  );
  check(
    "Coda · un fallimento resta in coda per il tentativo dopo",
    licenseJob?.status === "queued" && licenseJob.attempts === 1,
    `stato ${licenseJob?.status}, tentativi ${licenseJob?.attempts}, prossimo giro ${licenseJob?.runAfter?.toISOString()}`,
  );
  void run;

  /* Pulizia: l'autotest non lascia ordini finti nel database. */
  for (const j of ourJobs) await db.delete(job).where(eq(job.id, j.id));
  await db.delete(orderLine).where(eq(orderLine.orderId, created.id));
  await db.delete(order).where(eq(order.id, created.id));

  const failed = results.filter((r) => !r.ok);
  return Response.json(
    { ok: failed.length === 0, passed: results.length - failed.length, failed: failed.length, results },
    { status: failed.length === 0 ? 200 : 500 },
  );
}
