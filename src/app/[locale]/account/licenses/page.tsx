import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { listLicenses, listUnassignedBoards } from "@/lib/account";
import { requireUser } from "@/lib/session";
import s from "@/components/shop/shop.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Account" });
  return { title: t("licenses"), robots: { index: false } };
}

const STATUS: Record<string, string> = {
  active: "statusActive",
  expiring: "statusExpiring",
  expired: "statusExpired",
  suspended: "statusSuspended",
};

export default async function LicensesPage(props: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations("Account");
  const format = await getFormatter();
  const user = await requireUser(locale);

  const [licenses, pendingBoards] = await Promise.all([
    listLicenses(user.id),
    listUnassignedBoards(user.id),
  ]);

  const keygenOff = !process.env.KEYGEN_TOKEN;

  return (
    <section className={s.section}>
      <div className="wrap">
        <nav className={s.breadcrumb}>
          <Link href="/account">{t("title")}</Link>
          <span aria-hidden="true">/</span>
          <span>{t("licenses")}</span>
        </nav>

        <h1 className={s.title}>{t("licenses")}</h1>

        {keygenOff && (
          <p className={s.warning} style={{ marginTop: "var(--s-6)" }}>
            {t("licenseServerOff")}
          </p>
        )}

        {licenses.length === 0 ? (
          <p className={s.lede}>{t("noLicenses")}</p>
        ) : (
          <div className={s.tableBox} style={{ marginTop: "var(--s-8)" }}>
            <table className={s.cartTable}>
              <thead>
                <tr>
                  <th>{t("licenseProduct")}</th>
                  <th>{t("licenseKey")}</th>
                  <th>{t("licenseMachines")}</th>
                  <th>{t("licenseExpiry")}</th>
                  <th>{t("licenseStatus")}</th>
                </tr>
              </thead>
              <tbody>
                {licenses.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <div className={s.planName}>{l.productName}</div>
                      {l.entitlements && (l.entitlements as string[]).length > 0 && (
                        <div className={s.planEnt}>
                          {t("entitlements")}: {(l.entitlements as string[]).join(" · ")}
                        </div>
                      )}
                    </td>
                    <td className={s.mono}>{l.keyMasked ?? "—"}</td>
                    <td className={s.mono}>
                      {l.machinesUsed}
                      {l.machinesMax ? ` / ${l.machinesMax}` : ""}
                    </td>
                    <td className={s.mono}>
                      {l.expiresAt ? format.dateTime(l.expiresAt, "short") : "—"}
                    </td>
                    <td>{t(STATUS[l.status] ?? "statusActive")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pendingBoards.length > 0 && (
          <div style={{ marginTop: "var(--s-16)" }}>
            <h2 className={s.cardName} style={{ fontSize: "var(--t-xl)" }}>
              {t("boardsToAssign")}
            </h2>
            <p className={s.lede}>{t("boardsToAssignText")}</p>
            <ul className={s.list}>
              {pendingBoards.map((b) => (
                <li key={b.id} className={s.summaryLine}>
                  <span>
                    {b.description}
                    <span className={s.planEnt}>
                      {b.orderNumber} · {b.entitlement}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
