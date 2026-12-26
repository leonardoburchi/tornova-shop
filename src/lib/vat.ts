import "server-only";

/**
 * Quale IVA applicare, e perché.
 *
 * Le fatture le emette il gestionale a mano, ma il prezzo che il cliente paga
 * lo decide questo file: se è sbagliato qui, in fattura non si aggiusta più.
 *
 * ⚠️ LE ALIQUOTE VANNO CONTROLLATE. Cambiano per legge e questa tabella è una
 * fotografia: prima di andare online verificatela sull'elenco della
 * Commissione europea (VAT rates applied in the Member States).
 */

/** Aliquote ordinarie, in punti percentuali per mille (2250 = 22,5%). */
const EU_STANDARD_RATE: Record<string, number> = {
  AT: 2000, BE: 2100, BG: 2000, CY: 1900, CZ: 2100, DE: 1900, DK: 2500,
  EE: 2400, ES: 2100, FI: 2550, FR: 2000, GR: 2400, HR: 2500, HU: 2700,
  IE: 2300, IT: 2200, LT: 2100, LU: 1700, LV: 2100, MT: 1800, NL: 2100,
  PL: 2300, PT: 2300, RO: 2100, SE: 2500, SI: 2200, SK: 2300,
};

export const EU_COUNTRIES = Object.keys(EU_STANDARD_RATE);
export const HOME_COUNTRY = "IT";

/**
 * Finché il venduto verso i consumatori UE sta sotto i 10.000 € l'anno, su
 * quelle vendite si applica l'IVA italiana e non quella del paese del cliente.
 * Quando si supera la soglia (o ci si registra all'OSS per scelta), questa
 * diventa true e le aliquote diventano quelle del cliente.
 */
export const OSS_ACTIVE = process.env.VAT_OSS_ACTIVE === "true";

export type VatMode = "it" | "oss" | "reverse_charge" | "export";

export type VatDecision = {
  mode: VatMode;
  /** Aliquota per mille: 2200 = 22%. */
  rate: number;
  /** Una riga in italiano che spiega la scelta: finisce sull'ordine. */
  note: string;
  /** true quando la partita IVA andava verificata ma VIES non ha risposto. */
  needsReview: boolean;
};

export type VatInput = {
  country: string;
  /** La partita IVA scritta dal cliente, già ripulita. */
  vatNumber?: string | null;
  /** Esito della verifica su VIES: null = non verificata o VIES muto. */
  vatValid?: boolean | null;
};

export function decideVat({ country, vatNumber, vatValid }: VatInput): VatDecision {
  const cc = (country ?? "").trim().toUpperCase();

  if (cc === HOME_COUNTRY) {
    return {
      mode: "it",
      rate: EU_STANDARD_RATE.IT,
      note: "Italia: IVA 22%.",
      needsReview: false,
    };
  }

  if (!EU_COUNTRIES.includes(cc)) {
    return {
      mode: "export",
      rate: 0,
      note: "Fuori UE: operazione non imponibile. Per i beni servono dazi e codice doganale.",
      needsReview: false,
    };
  }

  // Da qui in poi siamo in UE, fuori dall'Italia.
  if (vatNumber) {
    if (vatValid === true) {
      return {
        mode: "reverse_charge",
        rate: 0,
        note: `Azienda UE con partita IVA valida su VIES (${cc}): inversione contabile, IVA 0.`,
        needsReview: false,
      };
    }
    if (vatValid === false) {
      // Partita IVA scritta ma non valida: si tratta come un privato.
      return {
        mode: OSS_ACTIVE ? "oss" : "it",
        rate: OSS_ACTIVE ? (EU_STANDARD_RATE[cc] ?? EU_STANDARD_RATE.IT) : EU_STANDARD_RATE.IT,
        note: `Partita IVA ${cc} non valida su VIES: trattato come privato.`,
        needsReview: true,
      };
    }
    // VIES non ha risposto: si incassa l'IVA e si controlla a mano.
    return {
      mode: OSS_ACTIVE ? "oss" : "it",
      rate: OSS_ACTIVE ? (EU_STANDARD_RATE[cc] ?? EU_STANDARD_RATE.IT) : EU_STANDARD_RATE.IT,
      note: `VIES non raggiungibile: IVA applicata, partita IVA ${cc} da verificare a mano.`,
      needsReview: true,
    };
  }

  if (OSS_ACTIVE) {
    return {
      mode: "oss",
      rate: EU_STANDARD_RATE[cc] ?? EU_STANDARD_RATE.IT,
      note: `Privato ${cc}: regime OSS, aliquota del paese del cliente.`,
      needsReview: false,
    };
  }

  return {
    mode: "it",
    rate: EU_STANDARD_RATE.IT,
    note: `Privato ${cc} sotto la soglia OSS: IVA italiana 22%.`,
    needsReview: false,
  };
}

/** IVA su un imponibile in centesimi, arrotondata al centesimo. */
export function vatOn(netCents: number, rate: number): number {
  return Math.round((netCents * rate) / 10000);
}

/* ------------------------------------------------------------------ */
/* VIES                                                                */
/* ------------------------------------------------------------------ */

/** Toglie spazi, punti e il prefisso del paese se ripetuto. */
export function normalizeVatNumber(raw: string): { country: string; number: string } | null {
  const clean = raw.replace(/[\s.\-/]/g, "").toUpperCase();
  const match = /^([A-Z]{2})([0-9A-Z]{2,12})$/.exec(clean);
  if (!match) return null;
  return { country: match[1], number: match[2] };
}

/**
 * Verifica una partita IVA europea su VIES.
 *
 * Se VIES non risponde entro il timeout torna null: NON si blocca il
 * checkout e NON si regala l'inversione contabile — si incassa l'IVA e
 * l'ordine resta da controllare.
 */
export async function checkVies(raw: string, timeoutMs = 4000): Promise<boolean | null> {
  const parsed = normalizeVatNumber(raw);
  if (!parsed) return false;
  if (!EU_COUNTRIES.includes(parsed.country)) return false;

  const url = `https://ec.europa.eu/taxation_customs/vies/rest-api/ms/${parsed.country}/vat/${parsed.number}`;

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { isValid?: boolean; userError?: string };
    if (typeof data.isValid !== "boolean") return null;
    return data.isValid;
  } catch {
    return null;
  }
}
