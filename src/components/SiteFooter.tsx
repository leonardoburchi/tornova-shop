import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Logo } from "./Logo";

export function SiteFooter() {
  const t = useTranslations("Footer");

  return (
    <footer className="regia bg-panel text-ink-2">
      {/* Il filetto del quartetto: ambra, corallo, verde, blu, nell'ordine
          degli archi del logo. */}
      <div className="grid h-[3px] grid-cols-4" aria-hidden="true">
        <span className="bg-q-amber" />
        <span className="bg-q-coral" />
        <span className="bg-q-green" />
        <span className="bg-q-blue" />
      </div>

      <div className="wrap grid grid-cols-2 gap-8 pt-16 pb-8 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <Link href="/" className="flex items-center gap-3 no-underline">
            <Logo size={26} />
            <b className="font-display text-[18px] font-medium text-ink">Tornova</b>
          </Link>
          <p className="mt-3 max-w-[34ch] text-sm">{t("tagline")}</p>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-[0.06em] text-ink">
            {t("products")}
          </h4>
          <FooterLink href="/ledwall-manager">LEDwall Manager</FooterLink>
          <FooterLink href="/basket-scoreboard">Basket Scoreboard</FooterLink>
          <FooterLink href="/shop/boards">{t("customBoards")}</FooterLink>
          <FooterLink href="/shop/hardware">{t("hardware")}</FooterLink>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-[0.06em] text-ink">
            {t("support")}
          </h4>
          <FooterLink href="/support">{t("docs")}</FooterLink>
          <FooterLink href="/support">{t("downloads")}</FooterLink>
          <FooterLink href="/account/licenses">{t("myLicenses")}</FooterLink>
          <FooterLink href="/support">{t("contact")}</FooterLink>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-[0.06em] text-ink">
            {t("company")}
          </h4>
          <FooterLink href="/company">{t("about")}</FooterLink>
          <FooterLink href="/legal/terms">{t("terms")}</FooterLink>
          <FooterLink href="/legal/privacy">{t("privacy")}</FooterLink>
        </div>
      </div>

      <div className="wrap border-t border-line pt-4 pb-16">
        <p className="text-xs text-ink-3">{t("legal", { year: new Date().getFullYear() })}</p>
      </div>
    </footer>
  );
}

function FooterLink({ href, children }: { href: never | string; children: React.ReactNode }) {
  return (
    <Link
      // @ts-expect-error — le rotte sono quelle di routing.pathnames
      href={href}
      className="block py-[3px] text-sm text-ink-2 no-underline hover:text-ink"
    >
      {children}
    </Link>
  );
}
