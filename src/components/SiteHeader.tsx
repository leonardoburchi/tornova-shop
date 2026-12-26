"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Logo } from "./Logo";
import { LocaleSwitch } from "./LocaleSwitch";
import { CartLink } from "./CartLink";

/** Le pagine di prodotto sono in regia: la barra le segue, invece di restare
    una striscia chiara sopra una pagina scura. */
const DARK_ROUTES = ["/ledwall-manager", "/basket-scoreboard"];

export function SiteHeader() {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  const dark = DARK_ROUTES.includes(pathname);

  return (
    <header
      className={`${dark ? "regia " : ""}sticky top-0 z-20 border-b border-line bg-panel/95 backdrop-blur`}
    >
      <a
        href="#contenuto"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-30 focus:rounded-sm focus:bg-accent focus:px-3 focus:py-2 focus:text-white"
      >
        {t("skipToContent")}
      </a>
      <div className="wrap-wide flex h-16 items-center gap-6">
        <Link href="/" className="flex flex-none items-center gap-3 no-underline">
          <Logo />
          <b className="font-display text-[18px] font-medium tracking-[-0.01em] text-ink">
            Tornova
          </b>
        </Link>

        <nav className="mr-auto hidden gap-6 md:flex">
          <Link href="/ledwall-manager" className="text-sm text-ink-2 no-underline hover:text-ink">
            {t("ledwall")}
          </Link>
          <Link href="/basket-scoreboard" className="text-sm text-ink-2 no-underline hover:text-ink">
            {t("scoreboard")}
          </Link>
          <Link href="/shop" className="text-sm text-ink-2 no-underline hover:text-ink">
            {t("shop")}
          </Link>
          <Link href="/support" className="text-sm text-ink-2 no-underline hover:text-ink">
            {t("support")}
          </Link>
          <Link href="/company" className="text-sm text-ink-2 no-underline hover:text-ink">
            {t("company")}
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-3 md:ml-0">
          <CartLink />
          <LocaleSwitch />
          <Link
            href="/sign-in"
            className="inline-flex h-9 flex-none items-center rounded-sm border border-line-strong px-4 text-sm font-medium text-ink no-underline hover:border-accent hover:text-accent-link"
          >
            {t("signIn")}
          </Link>
        </div>
      </div>
    </header>
  );
}
