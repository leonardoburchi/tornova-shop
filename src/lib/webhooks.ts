import "server-only";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { webhookEvent } from "@/db/schema";

/**
 * Registra un evento in arrivo. Torna false se lo abbiamo già visto.
 *
 * Stripe ripete gli eventi quando non riceve un 200, e li ripete anche
 * quando lo riceve tardi: senza questo controllo un cliente si ritroverebbe
 * due licenze per un pagamento solo. L'unicità è sul database
 * (`webhook_event_idx` su provider + event_id), non su un `if`.
 */
export async function recordWebhookEvent(input: {
  provider: "stripe" | "keygen";
  eventId: string;
  type: string;
  payload: unknown;
}): Promise<boolean> {
  try {
    await db.insert(webhookEvent).values({
      id: randomUUID(),
      provider: input.provider,
      eventId: input.eventId,
      type: input.type,
      payload: input.payload as Record<string, unknown>,
    });
    return true;
  } catch (err) {
    // Chiave duplicata: l'evento è già passato di qui.
    if (isDuplicateKey(err)) return false;
    throw err;
  }
}

/**
 * Drizzle incarta l'errore del driver, quindi `err.code` è vuoto e il codice
 * vero sta in `err.cause`. Si scorre la catena: senza questo, un evento
 * ripetuto farebbe fallire il webhook invece di essere ignorato, Stripe
 * continuerebbe a riprovare e l'ordine non verrebbe mai evaso.
 */
function isDuplicateKey(err: unknown): boolean {
  const seen = new Set<unknown>();
  let current: unknown = err;
  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current);
    const { code, errno } = current as { code?: unknown; errno?: unknown };
    if (code === "ER_DUP_ENTRY" || errno === 1062) return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

export async function markWebhookProcessed(provider: "stripe" | "keygen", eventId: string) {
  await db
    .update(webhookEvent)
    .set({ processedAt: new Date() })
    .where(and(eq(webhookEvent.provider, provider), eq(webhookEvent.eventId, eventId)));
}
