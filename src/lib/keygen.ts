import "server-only";

/**
 * Client del server licenze (Keygen self-hosted, license.blits.cloud).
 *
 * Il token di amministratore vive SOLO in questo processo: nessuna chiamata a
 * Keygen parte dal browser, e nessuna risposta grezza finisce in pagina.
 *
 * Sostituisce gli script PowerShell di CustomBoards:
 *   grant-board.ps1   → grantEntitlement()
 *   publish-pack.ps1   → createRelease() + uploadArtifact() + publishRelease()
 */

const BASE = (process.env.KEYGEN_URL ?? "https://license.blits.cloud").replace(/\/+$/, "");
const ACCOUNT = process.env.KEYGEN_ACCOUNT_ID ?? "";
const TOKEN = process.env.KEYGEN_TOKEN ?? "";

const MEDIA = "application/vnd.api+json";

export class KeygenError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
    readonly code?: string,
  ) {
    super(`Keygen ha risposto ${status}: ${detail}`);
    this.name = "KeygenError";
  }
}

type JsonApi<T = unknown> = { data: T; included?: unknown[]; meta?: unknown };

async function call<T>(
  path: string,
  init: { method?: string; body?: unknown; headers?: Record<string, string> } = {},
): Promise<JsonApi<T>> {
  if (!ACCOUNT || !TOKEN) {
    throw new Error("KEYGEN_ACCOUNT_ID e KEYGEN_TOKEN non sono impostati.");
  }

  const res = await fetch(`${BASE}/v1/accounts/${ACCOUNT}/${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: MEDIA,
      ...(init.body ? { "Content-Type": MEDIA } : {}),
      ...init.headers,
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });

  if (res.status === 204) return { data: null as T };

  const text = await res.text();
  const parsed = text ? JSON.parse(text) : {};

  if (!res.ok) {
    const first = parsed?.errors?.[0];
    throw new KeygenError(res.status, first?.detail ?? res.statusText, first?.code);
  }

  return parsed as JsonApi<T>;
}

type Resource = { id: string; type: string; attributes: Record<string, unknown> };

/* --------------------------------------------------------------------
   Utenti
   -------------------------------------------------------------------- */

/** Crea l'utente sul server licenze: tutte le sue licenze staranno insieme. */
export async function createKeygenUser(input: {
  email: string;
  firstName?: string;
  lastName?: string;
}): Promise<string> {
  const { data } = await call<Resource>("users", {
    method: "POST",
    body: {
      data: {
        type: "users",
        attributes: {
          email: input.email,
          firstName: input.firstName,
          lastName: input.lastName,
        },
      },
    },
  });
  return data.id;
}

/* --------------------------------------------------------------------
   Licenze
   -------------------------------------------------------------------- */

/** Rilascia una licenza da una policy, legata a un utente, con la scadenza. */
export async function createLicense(input: {
  policyId: string;
  keygenUserId?: string;
  expiresAt: Date;
  name?: string;
  metadata?: Record<string, unknown>;
}): Promise<Resource> {
  const { data } = await call<Resource>("licenses", {
    method: "POST",
    body: {
      data: {
        type: "licenses",
        attributes: {
          name: input.name,
          expiry: input.expiresAt.toISOString(),
          metadata: input.metadata ?? {},
        },
        relationships: {
          policy: { data: { type: "policies", id: input.policyId } },
          ...(input.keygenUserId
            ? { owner: { data: { type: "users", id: input.keygenUserId } } }
            : {}),
        },
      },
    },
  });
  return data;
}

/**
 * Rinnovo: si sposta la scadenza della licenza esistente. La chiave non cambia
 * e il cliente non deve riattivare i PC.
 */
export async function extendLicense(licenseId: string, newExpiry: Date): Promise<Resource> {
  const { data } = await call<Resource>(`licenses/${encodeURIComponent(licenseId)}`, {
    method: "PATCH",
    body: {
      data: { type: "licenses", attributes: { expiry: newExpiry.toISOString() } },
    },
  });
  return data;
}

export async function getLicense(idOrKey: string): Promise<Resource> {
  const { data } = await call<Resource>(`licenses/${encodeURIComponent(idOrKey)}`);
  return data;
}

export async function listLicensesForUser(keygenUserId: string): Promise<Resource[]> {
  const { data } = await call<Resource[]>(
    `licenses?user=${encodeURIComponent(keygenUserId)}&limit=100`,
  );
  return data;
}

/* --------------------------------------------------------------------
   Diritti — è così che si vende un tabellone
   -------------------------------------------------------------------- */

async function entitlementIdByCode(code: string): Promise<string> {
  const { data } = await call<Resource[]>(
    `entitlements?limit=100&query[code]=${encodeURIComponent(code)}`,
  );
  const found = data.find((e) => e.attributes.code === code);
  if (!found) throw new Error(`Il diritto ${code} non esiste su Keygen.`);
  return found.id;
}

/** Dopo l'acquisto di un tabellone: la licenza ottiene BOARD_<NOME>. */
export async function grantEntitlement(licenseId: string, code: string): Promise<void> {
  const entitlementId = await entitlementIdByCode(code);
  await call(`licenses/${encodeURIComponent(licenseId)}/entitlements`, {
    method: "POST",
    body: { data: [{ type: "entitlements", id: entitlementId }] },
  });
}

export async function revokeEntitlement(licenseId: string, code: string): Promise<void> {
  const entitlementId = await entitlementIdByCode(code);
  await call(`licenses/${encodeURIComponent(licenseId)}/entitlements`, {
    method: "DELETE",
    body: { data: [{ type: "entitlements", id: entitlementId }] },
  });
}

/* --------------------------------------------------------------------
   PC attivati — oggi è assistenza fatta a mano
   -------------------------------------------------------------------- */

export async function listMachines(licenseId: string): Promise<Resource[]> {
  const { data } = await call<Resource[]>(
    `machines?license=${encodeURIComponent(licenseId)}&limit=100`,
  );
  return data;
}

/** Libera un PC: il cliente può riattivare la licenza su un'altra macchina. */
export async function releaseMachine(machineId: string): Promise<void> {
  await call(`machines/${encodeURIComponent(machineId)}`, { method: "DELETE" });
}
