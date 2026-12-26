import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db, schema } from "@/db";
import { sendMail } from "./email";

export const auth = betterAuth({
  appName: "Tornova",
  baseURL: process.env.BETTER_AUTH_URL ?? process.env.APP_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "mysql",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    // Una licenza vale soldi: l'indirizzo si verifica prima di poter comprare.
    requireEmailVerification: true,
    minPasswordLength: 10,
    sendResetPassword: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: "Tornova · reimposta la password",
        text: `Per scegliere una password nuova apri questo indirizzo:\n\n${url}\n\nSe non l'hai chiesto tu, ignora questo messaggio.`,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: "Tornova · conferma il tuo indirizzo",
        text: `Benvenuto in Tornova.\n\nPer confermare l'indirizzo apri questo link:\n\n${url}\n\nServe per poter comprare e per ritrovare le tue licenze.`,
      });
    },
  },
  user: {
    additionalFields: {
      locale: { type: "string", defaultValue: "it", input: true },
      keygenUserId: { type: "string", required: false, input: false },
      role: { type: "string", defaultValue: "customer", input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  advanced: {
    database: { generateId: () => crypto.randomUUID() },
  },
});

export type Session = typeof auth.$Infer.Session;
