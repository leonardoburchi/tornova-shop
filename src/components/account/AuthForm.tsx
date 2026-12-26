"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getPathname, useRouter } from "@/i18n/navigation";
import { authClient } from "@/lib/auth-client";
import s from "@/components/shop/shop.module.css";

type Mode = "sign-in" | "sign-up";

export function AuthForm({ mode }: { mode: Mode }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const router = useRouter();

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setError(null);

    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "");

    try {
      if (mode === "sign-up") {
        const { error } = await authClient.signUp.email({
          email,
          password,
          name,
          // L'indirizzo tradotto, non "/it/account": quello non esiste.
          callbackURL: getPathname({ href: "/account", locale }),
        });
        if (error) {
          setError(error.code === "USER_ALREADY_EXISTS" ? t("emailTaken") : t("genericError"));
          return;
        }
        // La sessione arriva dopo la conferma dell'indirizzo.
        setSent(true);
        return;
      }

      const { error } = await authClient.signIn.email({ email, password });
      if (error) {
        setError(
          error.status === 403
            ? t("verifyFirst")
            : error.status === 401
              ? t("wrongCredentials")
              : t("genericError"),
        );
        return;
      }
      router.push("/account");
      router.refresh();
    } catch {
      setError(t("genericError"));
    } finally {
      setPending(false);
    }
  }

  if (sent) {
    return (
      <p className={s.warning} role="status">
        {t("checkEmail")}
      </p>
    );
  }

  return (
    <form action={onSubmit} className={s.form} style={{ maxWidth: 420 }}>
      <div style={{ display: "grid", gap: "var(--s-4)" }}>
        {mode === "sign-up" && (
          <div className={s.field}>
            <label htmlFor="name">{t("name")}</label>
            <input id="name" name="name" required autoComplete="name" />
          </div>
        )}

        <div className={s.field}>
          <label htmlFor="email">{t("email")}</label>
          <input id="email" name="email" type="email" required autoComplete="email" />
        </div>

        <div className={s.field}>
          <label htmlFor="password">{t("password")}</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={10}
            autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
          />
          {mode === "sign-up" && <span className={s.fieldHelp}>{t("passwordHelp")}</span>}
        </div>
      </div>

      {error && (
        <p className={s.warning} role="alert">
          {error}
        </p>
      )}

      <div className={s.formActions}>
        <button className={s.btn} type="submit" disabled={pending}>
          {mode === "sign-up" ? t("signUp") : t("signIn")}
        </button>
      </div>
    </form>
  );
}
