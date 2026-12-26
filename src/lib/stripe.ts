import "server-only";

import Stripe from "stripe";

let client: Stripe | null = null;

/**
 * Stripe c'è solo se la chiave c'è. Senza, il checkout lo dice invece di
 * esplodere: così il portale gira anche su una macchina senza credenziali.
 */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  client ??= new Stripe(key, { typescript: true });
  return client;
}

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}
