"use server";

import { revalidatePath } from "next/cache";
import { redirect as externalRedirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { addToCart, clearCart, getCart, removeFromCart, setQuantity } from "./cart";
import { runPendingJobs } from "./jobs";
import { createPendingOrder, markPaidAndEnqueue, type Billing } from "./orders";
import { getSession } from "./session";
import { getStripe } from "./stripe";
import { checkVies } from "./vat";

export async function addToCartAction(formData: FormData) {
  const sku = String(formData.get("sku") ?? "");
  if (sku) await addToCart(sku);
  revalidatePath("/", "layout");
}

export async function setQuantityAction(formData: FormData) {
  const sku = String(formData.get("sku") ?? "");
  const qty = Number(formData.get("qty") ?? 0);
  if (sku) await setQuantity(sku, Number.isFinite(qty) ? qty : 0);
  revalidatePath("/", "layout");
}

export async function removeFromCartAction(formData: FormData) {
  const sku = String(formData.get("sku") ?? "");
  if (sku) await removeFromCart(sku);
  revalidatePath("/", "layout");
}

/* ------------------------------------------------------------------ */
/* Checkout                                                            */
/* ------------------------------------------------------------------ */

const optional = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));

const billingSchema = z.object({
  name: z.string().trim().min(2).max(255),
  email: z.string().trim().email().max(255),
  company: optional(255),
  vatNumber: optional(32),
  taxCode: optional(32),
  sdiCode: optional(16),
  pec: optional(255),
  street: z.string().trim().min(3).max(255),
  city: z.string().trim().min(2).max(128),
  zip: z.string().trim().min(3).max(16),
  province: optional(64),
  country: z.string().trim().length(2).transform((v) => v.toUpperCase()),
  phone: optional(32),
});

export type CheckoutState = {
  error?: "invalid" | "empty" | "blocked" | "no-stripe";
  fieldErrors?: Record<string, string>;
};

export async function checkoutAction(
  _prev: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const locale = (await getLocale()) as Locale;

  const parsed = billingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { error: "invalid", fieldErrors };
  }

  const cart = await getCart(locale);
  if (cart.lines.length === 0) return { error: "empty" };
  // Una riga senza prezzo non si paga: meglio fermarsi che incassare uno zero.
  if (cart.blocked) return { error: "blocked" };

  const d = parsed.data;
  const billing: Billing = {
    name: d.name,
    email: d.email,
    street: d.street,
    city: d.city,
    zip: d.zip,
    country: d.country,
    company: d.company || null,
    vatNumber: d.vatNumber || null,
    taxCode: d.taxCode || null,
    sdiCode: d.sdiCode || null,
    pec: d.pec || null,
    province: d.province || null,
    phone: d.phone || null,
  };

  // La partita IVA decide l'inversione contabile: si verifica adesso, non dopo.
  const vatValid = billing.vatNumber ? await checkVies(billing.vatNumber) : null;

  /* Se chi compra è dentro, l'ordine resta legato al suo account: è così che
     le licenze finiscono nella sua area clienti invece che nel vuoto. */
  const authSession = await getSession();

  const { id, number, totals } = await createPendingOrder({
    cart,
    billing,
    locale,
    vatValid,
    userId: authSession?.user?.id ?? null,
  });

  const stripe = getStripe();
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const successPath = locale === "it" ? "grazie" : "thank-you";

  /* Senza Stripe, in sviluppo, si può chiudere il giro per provare il rilascio
     della licenza. Mai in produzione, e il pulsante lo dice. */
  if (!stripe) {
    if (process.env.NODE_ENV !== "production" && process.env.DEV_FAKE_PAYMENTS === "true") {
      await markPaidAndEnqueue(id);
      void runPendingJobs().catch(() => {});
      await clearCart();
      redirect({
        href: { pathname: "/checkout/success", query: { order: number } },
        locale,
      });
    }
    return { error: "no-stripe" };
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: billing.email,
    client_reference_id: number,
    metadata: { orderId: id, orderNumber: number },
    locale: locale === "it" ? "it" : "en",
    line_items: [
      ...cart.lines.map((line) => ({
        quantity: line.qty,
        price_data: {
          currency: "eur",
          unit_amount: line.unitPriceCents,
          product_data: { name: `${line.name} — ${line.variantName}` },
        },
      })),
      // L'IVA la calcola il portale (vedi lib/vat.ts) e viaggia come una riga
      // sua: la causale del regime resta sull'ordine, per la fattura.
      ...(totals.vatCents > 0
        ? [
            {
              quantity: 1,
              price_data: {
                currency: "eur",
                unit_amount: totals.vatCents,
                product_data: { name: `IVA ${(totals.vat.rate / 100).toFixed(0)}%` },
              },
            },
          ]
        : []),
    ],
    success_url: `${appUrl}/${locale}/checkout/${successPath}?order=${number}`,
    cancel_url: `${appUrl}/${locale}/checkout`,
  });

  await clearCart();
  if (!session.url) return { error: "no-stripe" };
  // Indirizzo di Stripe, fuori dal sito: qui serve il redirect di Next, non
  // quello di next-intl, che conosce solo le rotte del portale.
  externalRedirect(session.url);
}
