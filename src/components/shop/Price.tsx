import { useFormatter, useTranslations } from "next-intl";

/**
 * Un prezzo a 0 non è gratis: è un prezzo che nessuno ha ancora deciso.
 * Lo si dice, invece di scrivere «0,00 €».
 */
export function Price({
  cents,
  from = false,
  className,
}: {
  cents: number;
  from?: boolean;
  className?: string;
}) {
  const t = useTranslations("Shop");
  const format = useFormatter();

  if (!cents) {
    return <span className={className}>{t("priceTbd")}</span>;
  }
  return (
    <span className={className}>
      {from ? `${t("priceFrom")} ` : ""}
      {format.number(cents / 100, "price")}
    </span>
  );
}
