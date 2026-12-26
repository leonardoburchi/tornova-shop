import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("NotFound");

  return (
    <section className="py-24">
      <div className="wrap">
        <p className="font-mono text-sm text-ink-3">404</p>
        <h1 className="mt-3">{t("title")}</h1>
        <p className="measure mt-4 text-[18px] leading-[28px] text-ink-2">{t("text")}</p>
        <Link
          href="/"
          className="mt-8 inline-flex h-11 items-center rounded-sm bg-accent px-6 font-medium text-white no-underline hover:bg-accent-hover"
        >
          {t("home")}
        </Link>
      </div>
    </section>
  );
}
