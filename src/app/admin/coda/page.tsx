import { desc } from "drizzle-orm";
import { db } from "@/db";
import { job } from "@/db/schema";
import { retryJobAction } from "@/lib/admin-actions";
import { when } from "@/lib/format";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Coda" };

const TYPES: Record<string, string> = {
  issue_license: "Rilascio licenza",
  grant_board: "Assegnazione tabellone",
};

const STATUS: Record<string, { label: string; cls: string }> = {
  queued: { label: "In coda", cls: "pillStandby" },
  running: { label: "In corso", cls: "pillStandby" },
  done: { label: "Fatto", cls: "pillLive" },
  failed: { label: "Fallito", cls: "pillAlert" },
};

export default async function QueuePage() {
  const jobs = await db.select().from(job).orderBy(desc(job.createdAt)).limit(100);
  const stuck = jobs.filter((j) => j.status === "failed" || (j.status === "queued" && j.attempts > 0));

  return (
    <>
      <h1 className={s.h1}>Coda</h1>
      <p className={s.lede}>
        Quello che deve succedere dopo un pagamento: rilasciare una licenza, assegnare un
        tabellone. Se il server delle licenze non risponde il lavoro resta qui e si ritenta da
        solo — il cliente ha già pagato, quindi niente si perde in silenzio.
      </p>

      {stuck.length > 0 && (
        <p className={`${s.note} ${s.error}`}>
          {stuck.length} {stuck.length === 1 ? "lavoro" : "lavori"} con un errore. Leggi il motivo
          nella colonna a destra: quasi sempre è una policy di Keygen che manca sulla variante.
        </p>
      )}

      {jobs.length === 0 ? (
        <p className={s.note}>Coda vuota.</p>
      ) : (
        <div className={s.box}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Lavoro</th>
                <th>Stato</th>
                <th className={s.num}>Tentativi</th>
                <th>Prossimo giro</th>
                <th>Errore</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => {
                const status = STATUS[j.status] ?? STATUS.queued;
                return (
                  <tr key={j.id}>
                    <td>
                      {TYPES[j.type] ?? j.type}
                      <div className={s.dim} style={{ fontSize: 12 }}>
                        {when(j.createdAt)}
                      </div>
                    </td>
                    <td>
                      <span className={`${s.pill} ${s[status.cls]}`}>{status.label}</span>
                    </td>
                    <td className={s.num}>{j.attempts}</td>
                    <td className={s.mono}>{j.status === "done" ? "—" : when(j.runAfter)}</td>
                    <td className={s.errorText} style={{ maxWidth: 380 }}>
                      {j.lastError ?? "—"}
                    </td>
                    <td>
                      {j.status !== "done" && (
                        <form action={retryJobAction}>
                          <input type="hidden" name="id" value={j.id} />
                          <button className={`${s.btn} ${s.btnQuiet}`} type="submit">
                            Ritenta
                          </button>
                        </form>
                      )}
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
