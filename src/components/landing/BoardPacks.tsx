import styles from "./packs.module.css";

export type Pack = {
  name: string;
  entitlement: string;
  text: string;
  theme: "classic" | "neon" | "street" | "frost";
};

/**
 * Le quattro schede dei tabelloni del catalogo. Qui dentro c'è un segnaposto;
 * nello shop al suo posto gira il tabellone vero in un iframe, con ?demo=1.
 */
export function BoardPacks({ packs }: { packs: Pack[] }) {
  return (
    <div className={styles.packs}>
      {packs.map((pack) => (
        <article key={pack.entitlement} className={styles.pack}>
          <div className={`${styles.shot} ${styles[pack.theme]}`} aria-hidden="true">
            <div className={styles.teams}>Virtus — Olimpia</div>
            <div className={styles.score}>78 : 65</div>
            <div className={styles.clock}>08:24</div>
          </div>
          <div className={styles.body}>
            <h3 className={styles.name}>{pack.name}</h3>
            <p className={styles.text}>{pack.text}</p>
            <code className={styles.entitlement}>{pack.entitlement}</code>
          </div>
        </article>
      ))}
    </div>
  );
}
