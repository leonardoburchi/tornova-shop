import "server-only";

import { headers } from "next/headers";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { auth } from "./auth";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** Per le pagine dell'area clienti: senza sessione si va all'accesso. */
export async function requireUser(locale: Locale) {
  const session = await getSession();
  if (!session?.user) redirect({ href: "/sign-in", locale });
  return session!.user;
}
