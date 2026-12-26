import styles from "./landing.module.css";

/**
 * La barra delle sezioni della landing, sotto quella del portale. Sono àncore
 * dentro la pagina, quindi restano <a href="#..."> e non Link tradotti.
 */
export function ProductNav({
  product,
  label,
  items,
  cta,
  ctaHref,
}: {
  product: string;
  label: string;
  items: { href: string; label: string }[];
  cta: string;
  ctaHref: string;
}) {
  return (
    <div className={styles.productNav}>
      <nav className={`wrap-wide ${styles.productNavInner}`} aria-label={label}>
        <span className={styles.productName}>{product}</span>
        <span className={styles.productNavLinks}>
          {items.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </span>
        <a className={`${styles.btn} ${styles.btnSm} ${styles.btnPrimary}`} href={ctaHref}>
          {cta}
        </a>
      </nav>
    </div>
  );
}
