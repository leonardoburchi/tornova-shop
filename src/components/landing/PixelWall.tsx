import styles from "./wall.module.css";

const COLORS = ["var(--q-amber)", "var(--q-coral)", "var(--q-green)", "var(--q-blue)"];
const COLS = 8;
const ROWS = 3;
/** Due cabinet in meno in alto a destra (la forma a L) e un buco in mezzo. */
const MISSING = new Set(["0-7", "1-7", "1-3"]);

/**
 * Il muro come lo vede l'app: una griglia di cabinet, quelli mancanti compresi,
 * con la fetta di ogni uscita tinta del suo colore.
 */
export function PixelWall({
  outputLabel,
  resolution,
  missingNote,
  specs,
}: {
  outputLabel: (n: number) => string;
  resolution: string;
  missingNote: string;
  specs: string;
}) {
  return (
    <div className={styles.box}>
      <div className={styles.outs}>
        {COLORS.map((color, i) => (
          <div key={i} className={styles.out} style={{ borderTopColor: color }}>
            <div className={styles.outName} style={{ color }}>
              {outputLabel(i + 1)}
            </div>
            <div className={styles.outRes}>{resolution}</div>
          </div>
        ))}
      </div>

      <div className={styles.wall} aria-hidden="true">
        {Array.from({ length: ROWS * COLS }, (_, i) => {
          const row = Math.floor(i / COLS);
          const col = i % COLS;
          const gone = MISSING.has(`${row}-${col}`);
          return (
            <div
              key={i}
              className={gone ? `${styles.cab} ${styles.gone}` : styles.cab}
              style={gone ? undefined : { ["--o" as string]: COLORS[Math.floor(col / 2)] }}
              data-lit={gone ? undefined : ""}
            />
          );
        })}
      </div>

      <div className={styles.legend}>
        <span>
          <span className={styles.swatch} />
          {missingNote}
        </span>
        <span className={styles.specs}>{specs}</span>
      </div>
    </div>
  );
}
