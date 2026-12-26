import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { order } from "@/db/schema";
import { runPendingJobs } from "@/lib/jobs";
import { markPaidAndEnqueue } from "@/lib/orders";
import { getStripe } from "@/lib/stripe";
import { markWebhookProcessed, recordWebhookEvent } from "@/lib/webhooks";

/** Il corpo deve restare grezzo: la firma si verifica sui byte. */
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) {
    return new Response("Stripe non configurato", { status: 503 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) return new Response("Firma mancante", { status: 400 });

  const raw = await req.text();

  let event;
  try {
    event = stripe.webhooks.constructEvent(raw, signature, secret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "firma non valida";
    return new Response(`Firma rifiutata: ${message}`, { status: 400 });
  }

  // Prima cosa: l'abbiamo già visto? Stripe ripete, noi no.
  const isNew = await recordWebhookEvent({
    provider: "stripe",
    eventId: event.id,
    type: event.type,
    payload: event as unknown,
  });
  if (!isNew) return Response.json({ received: true, duplicate: true });

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const orderId = session.metadata?.orderId;
      if (orderId) {
        await db
          .update(order)
          .set({
            stripeSessionId: session.id,
            stripePaymentIntentId:
              typeof session.payment_intent === "string" ? session.payment_intent : null,
          })
          .where(eq(order.id, orderId));
        await markPaidAndEnqueue(orderId);
        // I lavori girano subito, ma se falliscono restano in coda.
        void runPendingJobs().catch((err) => console.error("coda:", err));
      }
    }

    await markWebhookProcessed("stripe", event.id);
    return Response.json({ received: true });
  } catch (err) {
    // 500: Stripe riproverà, e il controllo sopra eviterà il doppione.
    console.error("webhook stripe:", err);
    return new Response("Errore nella lavorazione", { status: 500 });
  }
}
