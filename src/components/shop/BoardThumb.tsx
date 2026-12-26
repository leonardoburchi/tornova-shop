import styles from "./boardthumb.module.css";

/**
 * Segnaposto dell'anteprima di un tabellone, uno stile per pacchetto.
 *
 * Nel sito finito qui ci va un <iframe> con la pagina vera del tabellone e
 * `?demo=1&fit=1&lang=<lingua>`: le pagine esistono già e accettano quei
 * parametri. Serve prima che l'app serva i pacchetti installati.
 */
const THEMES: Record<string, string> = {
  "classic-arena": "classic",
  "neon-future": "neon",
  "street-playground": "street",
  "vintage-arena": "vintage",
  "christmas-tradition": "tradition",
  "christmas-frost": "frost",
  "christmas-sweater": "sweater",
};

export function BoardThumb({ boardId }: { boardId: string | null }) {
  const theme = (boardId && THEMES[boardId]) || "classic";
  return (
    <div className={`${styles.thumb} ${styles[theme]}`} aria-hidden="true">
      <div className={styles.teams}>Virtus — Olimpia</div>
      <div className={styles.score}>78 : 65</div>
      <div className={styles.clock}>08:24</div>
    </div>
  );
}
