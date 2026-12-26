/** Formati del backend: sempre italiani, è un'interfaccia interna. */

const money = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
const date = new Intl.DateTimeFormat("it-IT", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const day = new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" });

export function euro(cents: number): string {
  return money.format(cents / 100);
}

/** In euro con la virgola, per i campi da riempire a mano. */
export function euroInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

export function when(value: Date | string | null | undefined): string {
  if (!value) return "—";
  return date.format(typeof value === "string" ? new Date(value) : value);
}

export function onlyDay(value: Date | string | null | undefined): string {
  if (!value) return "—";
  return day.format(typeof value === "string" ? new Date(value) : value);
}
