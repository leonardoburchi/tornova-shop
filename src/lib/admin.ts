import "server-only";

import { redirect } from "next/navigation";
import { getSession } from "./session";

export type Staff = {
  id: string;
  name: string;
  email: string;
  role: "staff" | "admin";
};

/**
 * Il backend è per chi ci lavora. Senza sessione si va all'accesso; con una
 * sessione da cliente si riceve un 404, non un «non sei autorizzato»: chi non
 * deve entrare non ha motivo di sapere che c'è una porta.
 */
export async function requireStaff(): Promise<Staff> {
  const session = await getSession();
  const user = session?.user as
    | { id: string; name: string; email: string; role?: string }
    | undefined;

  if (!user) redirect("/it/accedi");
  if (user.role !== "admin" && user.role !== "staff") redirect("/it");

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as "staff" | "admin",
  };
}
