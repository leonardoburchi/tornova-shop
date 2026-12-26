"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { checkoutAction, type CheckoutState } from "@/lib/actions";
import s from "./shop.module.css";

const EU = [
  "AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "ES", "FI", "FR", "GR", "HR",
  "HU", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PL", "PT", "RO", "SE", "SI", "SK",
];
const OTHER = ["CH", "GB", "NO", "US", "CA", "AU", "JP", "BR", "AE"];

export function CheckoutForm({ canPay, devPay }: { canPay: boolean; devPay: boolean }) {
  const t = useTranslations("Checkout");
  const [state, formAction, pending] = useActionState<CheckoutState, FormData>(checkoutAction, {});

  const err = (field: string) => state.fieldErrors?.[field];

  return (
    <form action={formAction} className={s.form}>
      <h2 className={s.sectionTitle} style={{ marginTop: 0 }}>
        {t("billing")}
      </h2>

      <div className={s.formGrid}>
        <Field name="name" label={t("name")} error={err("name")} required autoComplete="name" />
        <Field
          name="email"
          label={t("email")}
          error={err("email")}
          required
          type="email"
          autoComplete="email"
        />
        <Field
          name="company"
          label={`${t("company")} (${t("optional")})`}
          error={err("company")}
          autoComplete="organization"
        />
        <Field
          name="vatNumber"
          label={`${t("vatNumber")} (${t("optional")})`}
          error={err("vatNumber")}
          help={t("vatHelp")}
          placeholder="IT01234567890"
        />
        <Field
          name="taxCode"
          label={`${t("taxCode")} (${t("optional")})`}
          error={err("taxCode")}
        />
        <Field
          name="sdiCode"
          label={`${t("sdiCode")} (${t("optional")})`}
          error={err("sdiCode")}
          help={t("sdiHelp")}
        />
        <Field name="pec" label={`${t("pec")} (${t("optional")})`} error={err("pec")} />
        <Field
          name="phone"
          label={`${t("phone")} (${t("optional")})`}
          error={err("phone")}
          autoComplete="tel"
        />
        <div className={s.formWide}>
          <Field
            name="street"
            label={t("street")}
            error={err("street")}
            required
            autoComplete="street-address"
          />
        </div>
        <Field name="zip" label={t("zip")} error={err("zip")} required autoComplete="postal-code" />
        <Field
          name="city"
          label={t("city")}
          error={err("city")}
          required
          autoComplete="address-level2"
        />
        <Field
          name="province"
          label={`${t("province")} (${t("optional")})`}
          error={err("province")}
          autoComplete="address-level1"
        />

        <div className={s.field}>
          <label htmlFor="country">{t("country")}</label>
          <select id="country" name="country" defaultValue="IT" autoComplete="country">
            <optgroup label="UE">
              {EU.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </optgroup>
            <optgroup label="—">
              {OTHER.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </optgroup>
          </select>
          {err("country") && <span className={s.fieldError}>{err("country")}</span>}
        </div>
      </div>

      {state.error && (
        <p className={s.warning} role="alert">
          {state.error === "invalid" && t("errorInvalid")}
          {state.error === "empty" && t("errorEmpty")}
          {state.error === "blocked" && t("errorBlocked")}
          {state.error === "no-stripe" && t("errorNoStripe")}
        </p>
      )}

      <div className={s.formActions}>
        <button className={s.btn} type="submit" disabled={pending}>
          {canPay ? t("pay") : t("payDev")}
        </button>
        {!canPay && devPay && <p className={s.btnNote}>{t("devNote")}</p>}
      </div>
    </form>
  );
}

function Field({
  name,
  label,
  error,
  help,
  required,
  type = "text",
  placeholder,
  autoComplete,
}: {
  name: string;
  label: string;
  error?: string;
  help?: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  return (
    <div className={s.field}>
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={help || error ? `${name}-help` : undefined}
      />
      {error ? (
        <span id={`${name}-help`} className={s.fieldError}>
          {error}
        </span>
      ) : help ? (
        <span id={`${name}-help`} className={s.fieldHelp}>
          {help}
        </span>
      ) : null}
    </div>
  );
}
