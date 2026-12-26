import type { NextRequest } from "next/server";
import { queueExpiryReminders, runPendingJobs } from "@/lib/jobs";

export const dynamic = "force-dynamic";

/**
 * Il battito quotidiano: mette in coda i promemoria di scadenza e fa girare
 * i lavori rimasti indietro.
 *
 * Sul VPS si chiama da cron una volta al giorno:
 *
 *   0 7 * * *  curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://.../api/cron
 *
 * Senza CRON_SECRET la rotta non risponde: una porta che fa partire lavori
 * non può restare aperta a chiunque.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new Response("Cron non configurato", { status: 503 });

  const given = req.headers.get("authorization");
  if (given !== `Bearer ${secret}`) return new Response("Non autorizzato", { status: 401 });

  const reminders = await queueExpiryReminders();
  const run = await runPendingJobs(50);

  return Response.json({ ok: true, reminders, jobs: run });
}
