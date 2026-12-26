import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { AuthForm } from "@/components/account/AuthForm";
import s from "@/components/shop/shop.module.css";

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Auth" });
  return { title: t("signInTitle"), robots: { index: false } };
}

export default async function SignInPage(props: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations("Auth");

  return (
    <section className={s.section}>
      <div className="wrap">
        <div className={s.head}>
          <h1 className={s.title}>{t("signInTitle")}</h1>
          <p className={s.lede}>{t("signInLede")}</p>
        </div>

        <div style={{ marginTop: "var(--s-8)" }}>
          <AuthForm mode="sign-in" />
          <p className={s.btnNote} style={{ marginTop: "var(--s-6)" }}>
            {t("noAccount")} <Link href="/sign-up">{t("signUp")}</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
