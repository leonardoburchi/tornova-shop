"use client";

import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

/**
 * IT / EN come testo, mai una bandiera: le bandiere sono paesi, non lingue.
 * Il cambio tiene la pagina in cui sei e traduce lo slug.
 */
export function LocaleSwitch() {
  const t = useTranslations("Nav");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();

  return (
    <div
      role="group"
      aria-label={t("language")}
      className="flex items-center gap-[2px] font-mono text-[13px]"
    >
      {routing.locales.map((l, i) => (
        <span key={l} className="flex items-center gap-[2px]">
          {i > 0 && <span aria-hidden="true" className="text-ink-3">/</span>}
          <button
            type="button"
            aria-pressed={l === locale}
            onClick={() =>
              router.replace(
                // @ts-expect-error — i parametri della rotta corrente valgono
                // anche per l'altra lingua: gli slug cambiano, i parametri no.
                { pathname, params },
                { locale: l },
              )
            }
            className={
              "rounded-xs px-[6px] py-[2px] uppercase " +
              (l === locale ? "bg-raised text-ink" : "text-ink-3 hover:text-ink")
            }
          >
            {l}
          </button>
        </span>
      ))}
    </div>
  );
}
