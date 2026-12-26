import "server-only";

import type { Mail } from "./email";

/**
 * I testi delle email, nelle due lingue.
 *
 * Non passano da next-intl: queste partono da lavori in coda, fuori da una
 * richiesta, dove il contesto delle traduzioni non c'è. Sono poche e vale la
 * pena scriverle a mano, una per una.
 *
 * Testo semplice, niente HTML: arriva ovunque, non finisce nello spam per una
 * immagine, e una chiave di licenza si copia meglio da una riga sola.
 */

type Locale = "it" | "en";

function appUrl(): string {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

function signature(locale: Locale): string {
  return locale === "it"
    ? "\n\nTornova\nSoftware e tabelloni per eventi dal vivo\n" + appUrl()
    : "\n\nTornova\nSoftware and scoreboards for live events\n" + appUrl();
}

function money(cents: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "it" ? "it-IT" : "en-GB", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

function day(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "it" ? "it-IT" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/* ------------------------------------------------------------------ */
/* Conferma d'ordine                                                    */
/* ------------------------------------------------------------------ */

export function orderPaidMail(input: {
  to: string;
  locale: Locale;
  orderNumber: string;
  lines: { description: string; quantity: number }[];
  netCents: number;
  vatCents: number;
  totalCents: number;
  vatNote: string | null;
  hasLicences: boolean;
}): Mail {
  const { locale } = input;
  const items = input.lines
    .map((l) => `  · ${l.description}${l.quantity > 1 ? ` × ${l.quantity}` : ""}`)
    .join("\n");

  if (locale === "it") {
    return {
      to: input.to,
      subject: `Tornova · ordine ${input.orderNumber} confermato`,
      text:
        `Abbiamo ricevuto il pagamento dell'ordine ${input.orderNumber}.\n\n` +
        `${items}\n\n` +
        `Imponibile: ${money(input.netCents, locale)}\n` +
        `IVA: ${money(input.vatCents, locale)}\n` +
        `Totale: ${money(input.totalCents, locale)}\n` +
        (input.vatNote ? `${input.vatNote}\n` : "") +
        (input.hasLicences
          ? `\nLe chiavi di licenza arrivano in un messaggio a parte, fra pochi minuti. Se non dovessero arrivare, scrivici: l'ordine è registrato e non serve ricomprare.\n`
          : "") +
        `\nL'ordine è nella tua area clienti: ${appUrl()}/it/area-clienti/ordini` +
        signature(locale),
    };
  }

  return {
    to: input.to,
    subject: `Tornova · order ${input.orderNumber} confirmed`,
    text:
      `We've received payment for order ${input.orderNumber}.\n\n` +
      `${items}\n\n` +
      `Net: ${money(input.netCents, locale)}\n` +
      `VAT: ${money(input.vatCents, locale)}\n` +
      `Total: ${money(input.totalCents, locale)}\n` +
      (input.vatNote ? `${input.vatNote}\n` : "") +
      (input.hasLicences
        ? `\nLicence keys arrive in a separate message within a few minutes. If they don't, write to us: the order is recorded and there's no need to buy again.\n`
        : "") +
      `\nYour order is in your account: ${appUrl()}/en/account/orders` +
      signature(locale),
  };
}

/* ------------------------------------------------------------------ */
/* La chiave di licenza                                                 */
/* ------------------------------------------------------------------ */

export function licenseIssuedMail(input: {
  to: string;
  locale: Locale;
  productName: string;
  key: string;
  expiresAt: Date;
  orderNumber: string;
}): Mail {
  const { locale } = input;

  if (locale === "it") {
    return {
      to: input.to,
      subject: `Tornova · la tua chiave per ${input.productName}`,
      text:
        `Ecco la chiave di licenza dell'ordine ${input.orderNumber}.\n\n` +
        `Prodotto: ${input.productName}\n` +
        `Chiave:\n\n    ${input.key}\n\n` +
        `Valida fino al ${day(input.expiresAt, locale)}.\n\n` +
        `Come si attiva: apri il programma, vai su Impostazioni → Licenza, scegli «Attiva licenza…» e incolla la chiave. ` +
        `L'attivazione lega la licenza a quel computer; dopo, il programma funziona anche senza rete per tutta la durata.\n\n` +
        `Tieni da parte questo messaggio: la chiave intera la trovi solo qui. ` +
        `Nell'area clienti vedi la licenza e i computer attivati, ma della chiave mostriamo solo le ultime cifre.\n\n` +
        `Le tue licenze: ${appUrl()}/it/area-clienti/licenze` +
        signature(locale),
    };
  }

  return {
    to: input.to,
    subject: `Tornova · your key for ${input.productName}`,
    text:
      `Here is the licence key for order ${input.orderNumber}.\n\n` +
      `Product: ${input.productName}\n` +
      `Key:\n\n    ${input.key}\n\n` +
      `Valid until ${day(input.expiresAt, locale)}.\n\n` +
      `To activate: open the program, go to Settings → Licence, choose "Activate licence…" and paste the key. ` +
      `Activation ties the licence to that computer; after that the program works without a network for the whole period.\n\n` +
      `Keep this message: the full key is only here. ` +
      `Your account shows the licence and the activated computers, but only the last digits of the key.\n\n` +
      `Your licences: ${appUrl()}/en/account/licences` +
      signature(locale),
  };
}

/* ------------------------------------------------------------------ */
/* Tabellone assegnato                                                  */
/* ------------------------------------------------------------------ */

export function boardGrantedMail(input: {
  to: string;
  locale: Locale;
  boardName: string;
  keyMasked: string | null;
  orderNumber: string;
}): Mail {
  const { locale } = input;
  const which = input.keyMasked ? ` (${input.keyMasked})` : "";

  if (locale === "it") {
    return {
      to: input.to,
      subject: `Tornova · ${input.boardName} è sulla tua licenza`,
      text:
        `Il tabellone ${input.boardName} dell'ordine ${input.orderNumber} è stato aggiunto alla tua licenza${which}.\n\n` +
        `Non devi scaricare niente: al prossimo avvio del programma, o premendo «Controlla licenza», ` +
        `il tabellone si installa da solo e compare fra quelli disponibili.\n\n` +
        `Colori, loghi e scritte si cambiano dalla scheda Impostazioni tabelloni e restano anche quando il tabellone si aggiorna.` +
        signature(locale),
    };
  }

  return {
    to: input.to,
    subject: `Tornova · ${input.boardName} is on your licence`,
    text:
      `The ${input.boardName} scoreboard from order ${input.orderNumber} has been added to your licence${which}.\n\n` +
      `There's nothing to download: the next time you start the program, or when you press "Check licence", ` +
      `the scoreboard installs itself and appears among the available ones.\n\n` +
      `Colours, logos and wording are changed from the Scoreboard settings tab and survive the scoreboard's own updates.` +
      signature(locale),
  };
}

/* ------------------------------------------------------------------ */
/* Licenza in scadenza                                                  */
/* ------------------------------------------------------------------ */

export function licenseExpiringMail(input: {
  to: string;
  locale: Locale;
  productName: string;
  keyMasked: string | null;
  expiresAt: Date;
  days: number;
}): Mail {
  const { locale, days } = input;
  const which = input.keyMasked ? ` (${input.keyMasked})` : "";

  if (locale === "it") {
    const when =
      days <= 1 ? "domani" : days <= 7 ? `fra ${days} giorni` : `fra ${days} giorni`;
    return {
      to: input.to,
      subject: `Tornova · la licenza di ${input.productName} scade ${when}`,
      text:
        `La licenza di ${input.productName}${which} scade il ${day(input.expiresAt, locale)}.\n\n` +
        `Rinnovandola la chiave resta la stessa e non devi riattivare i computer: ` +
        `si sposta solo la scadenza.\n\n` +
        `Se hai una partita in programma dopo quella data, rinnova prima: ` +
        `senza licenza valida il programma torna in modalità di prova.\n\n` +
        `Rinnova: ${appUrl()}/it/area-clienti/licenze` +
        signature(locale),
    };
  }

  const when = days <= 1 ? "tomorrow" : `in ${days} days`;
  return {
    to: input.to,
    subject: `Tornova · your ${input.productName} licence expires ${when}`,
    text:
      `The licence for ${input.productName}${which} expires on ${day(input.expiresAt, locale)}.\n\n` +
      `If you renew, the key stays the same and you don't have to reactivate the computers: ` +
      `only the expiry date moves.\n\n` +
      `If you have a game after that date, renew before it: ` +
      `without a valid licence the program goes back to trial mode.\n\n` +
      `Renew: ${appUrl()}/en/account/licences` +
      signature(locale),
  };
}
