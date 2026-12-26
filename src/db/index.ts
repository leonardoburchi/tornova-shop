import "server-only";

import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

/* mysql2 non si collega alla creazione del pool: il valore si usa alla prima
   query. Così la build non ha bisogno di un database, ma se la variabile manca
   in produzione lo diciamo subito nei log invece di far sparire il problema. */
const url = process.env.DATABASE_URL ?? "mysql://tornova:tornova@127.0.0.1:3306/tornova";
if (!process.env.DATABASE_URL && process.env.NODE_ENV === "production") {
  console.warn("DATABASE_URL non è impostata: uso il valore di sviluppo, le query falliranno.");
}

/** Un pool solo, anche in sviluppo con il ricaricamento a caldo. */
const globalForDb = globalThis as unknown as { tornovaPool?: mysql.Pool };

const pool =
  globalForDb.tornovaPool ??
  mysql.createPool({ uri: url, connectionLimit: 10, timezone: "Z" });

if (process.env.NODE_ENV !== "production") globalForDb.tornovaPool = pool;

export const db = drizzle(pool, { schema, mode: "default", casing: "snake_case" });
export { schema };
