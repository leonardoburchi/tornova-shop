import { Star } from "@/components/Logo";
import styles from "./landing.module.css";

/** Una riga di elenco col punto a stella: il segno del marchio al lavoro. */
export function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.note}>
      <Star className={styles.noteStar} />
      <p className={styles.noteText}>{children}</p>
    </div>
  );
}

/** Il sopratitolo di sezione, con la stella davanti. */
export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className={styles.eyebrow}>
      <Star />
      {children}
    </p>
  );
}
