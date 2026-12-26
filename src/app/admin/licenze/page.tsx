import { desc, eq, like, or } from "drizzle-orm";
import { db } from "@/db";
import { license, user } from "@/db/schema";
import { onlyDay } from "@/lib/format";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Licenze" };

const STATUS: Record<string, { label: string; cls: string }> = {
  active: { label: "Attiva", cls: "pillLive" },
  expiring: { label: "In scadenza", cls: "pillStandby" },
  expired: { label: "Scaduta", cls: "pillAlert" },
  suspended: { label: "Sospesa", cls: "pillAlert" },
};

export default async function LicensesPage(props: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await props.searchParams;
  const term = (q ?? "").trim();

  const rows = await db
    .select({
      id: license.id,
      productName: license.productName,
      keyMasked: license.keyMasked,
      keygenLicenseId: license.keygenLicenseId,
      status: license.status,
      expiresAt: license.expiresAt,
      machinesUsed: license.machinesUsed,
      machinesMax: license.machinesMax,
      entitlements: license.entitlements,
      email: user.email,
      userName: user.name,
    })
    .from(license)
    .leftJoin(user, eq(user.id, license.userId))
    .where(
      term
        ? or(
            like(user.email, `%${term}%`),
            like(license.keyMasked, `%${term}%`),
            like(license.keygenLicenseId, `%${term}%`),
          )
        : undefined,
    )
    .orderBy(desc(license.createdAt))
    .limit(200);

  const keygenOff = !process.env.KEYGEN_TOKEN;

  return (
    <>
      <h1 className={s.h1}>Licenze</h1>
      <p className={s.lede}>
        Lo specchio locale del server delle licenze: cerca per email, chiave o identificativo.
        Estendere una scadenza, assegnare un diritto e liberare un PC si fanno da qui appena
        c&apos;è il token di Keygen.
      </p>

      {keygenOff && (
        <p className={`${s.note} ${s.error}`}>
          <code>KEYGEN_TOKEN</code> non è impostato: il portale non parla con
          <code> license.blits.cloud</code>, quindi qui si vede solo quello che ha in archivio e
          non si può agire sulle licenze.
        </p>
      )}

      <form className={s.toolbar} action="/admin/licenze">
        <label className="sr-only" htmlFor="q">
          Cerca
        </label>
        <input
          id="q"
          className={s.search}
          name="q"
          defaultValue={term}
          placeholder="email, chiave o identificativo"
        />
        <button className={s.btn} type="submit">
          Cerca
        </button>
      </form>

      {rows.length === 0 ? (
        <p className={s.note}>
          {term ? `Nessuna licenza per «${term}».` : "Nessuna licenza in archivio."}
        </p>
      ) : (
        <div className={s.box}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Prodotto</th>
                <th>Chiave</th>
                <th>PC</th>
                <th>Scadenza</th>
                <th>Stato</th>
                <th>Diritti</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((l) => {
                const status = STATUS[l.status] ?? STATUS.active;
                return (
                  <tr key={l.id}>
                    <td>
                      {l.userName ?? "—"}
                      <div className={s.dim} style={{ fontSize: 12 }}>
                        {l.email ?? "senza account"}
                      </div>
                    </td>
                    <td>{l.productName}</td>
                    <td className={s.mono}>{l.keyMasked ?? "—"}</td>
                    <td className={s.mono}>
                      {l.machinesUsed}
                      {l.machinesMax ? ` / ${l.machinesMax}` : ""}
                    </td>
                    <td className={s.mono}>{onlyDay(l.expiresAt)}</td>
                    <td>
                      <span className={`${s.pill} ${s[status.cls]}`}>{status.label}</span>
                    </td>
                    <td className={s.dim} style={{ fontSize: 12 }}>
                      {((l.entitlements as string[] | null) ?? []).join(" · ") || "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
