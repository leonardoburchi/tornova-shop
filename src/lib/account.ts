import "server-only";

import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { license, order, orderLine } from "@/db/schema";

export async function listLicenses(userId: string) {
  return db
    .select()
    .from(license)
    .where(eq(license.userId, userId))
    .orderBy(desc(license.createdAt));
}

export async function listOrders(userId: string) {
  return db.select().from(order).where(eq(order.userId, userId)).orderBy(desc(order.createdAt));
}

/**
 * Tabelloni pagati che non sono ancora finiti su una licenza.
 *
 * Succede quando si compra un tabellone senza avere una licenza, o avendone
 * più d'una: la scelta la fa il cliente da qui, e il lavoro in coda riparte.
 */
export async function listUnassignedBoards(userId: string) {
  const paid = await db
    .select({ id: order.id, number: order.number })
    .from(order)
    .where(and(eq(order.userId, userId), inArray(order.status, ["paid", "fulfilled"])));

  if (paid.length === 0) return [];

  const lines = await db
    .select()
    .from(orderLine)
    .where(
      and(
        inArray(
          orderLine.orderId,
          paid.map((o) => o.id),
        ),
        eq(orderLine.kind, "board"),
        isNull(orderLine.targetLicenseId),
      ),
    );

  const numberById = new Map(paid.map((o) => [o.id, o.number]));
  return lines.map((line) => ({
    id: line.id,
    description: line.description,
    orderNumber: numberById.get(line.orderId) ?? "",
    entitlement: (line.meta as { boardEntitlement?: string } | null)?.boardEntitlement ?? null,
  }));
}
