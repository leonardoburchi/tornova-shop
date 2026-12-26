import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "mysql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "mysql://tornova:tornova@127.0.0.1:3306/tornova",
  },
  casing: "snake_case",
  verbose: true,
  strict: true,
});
