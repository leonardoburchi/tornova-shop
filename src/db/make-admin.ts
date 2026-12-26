/**
 * Nomina amministratore un account che esiste già.
 *
 *   node --env-file=.env src/db/make-admin.ts leonardo@example.com
 *
 * L'account si registra prima dal sito come tutti: qui si cambia solo il
 * ruolo. Non c'è una pagina per farlo, di proposito.
 */
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as s from "./schema.ts";

const email = process.argv[2];
if (!email) {
  console.error("Serve l'email: node --env-file=.env src/db/make-admin.ts <email>");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL non impostata.");
  process.exit(1);
}

const pool = mysql.createPool({ uri: url });
const db = drizzle(pool, { schema: s, mode: "default", casing: "snake_case" });

const [found] = await db.select().from(s.user).where(eq(s.user.email, email)).limit(1);
if (!found) {
  console.error(`Nessun account con l'indirizzo ${email}. Registrati prima dal sito.`);
  await pool.end();
  process.exit(1);
}

await db.update(s.user).set({ role: "admin" }).where(eq(s.user.id, found.id));
console.log(`${email} ora è amministratore.`);
await pool.end();
