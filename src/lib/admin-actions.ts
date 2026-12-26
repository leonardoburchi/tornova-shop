"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { job, variant } from "@/db/schema";
import { requireStaff } from "./admin";
import { runPendingJobs } from "./jobs";

/**
 * Cambia il prezzo di una variante. Si scrive in euro con la virgola, come
 * viene naturale, e si salva in centesimi: 0 significa «ancora da definire» e
 * lo shop lo dice al cliente invece di mostrare 0,00 €.
 */
export async function updatePriceAction(formData: FormData) {
  await requireStaff();

  const sku = String(formData.get("sku") ?? "");
  const raw = String(formData.get("price") ?? "").trim().replace(",", ".");
  if (!sku) return;

  const euro = Number(raw);
  if (!Number.isFinite(euro) || euro < 0) return;

  await db
    .update(variant)
    .set({ priceCents: Math.round(euro * 100) })
    .where(eq(variant.sku, sku));

  revalidatePath("/admin/prezzi");
  revalidatePath("/", "layout");
}

/** Rimette in coda un lavoro fallito, subito. */
export async function retryJobAction(formData: FormData) {
  await requireStaff();

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await db
    .update(job)
    .set({ status: "queued", runAfter: new Date(), lastError: null })
    .where(eq(job.id, id));

  await runPendingJobs(5);
  revalidatePath("/admin/coda");
}
