import Image from "next/image";
import styles from "./photo.module.css";

/**
 * Una fotografia vera, con la sua didascalia.
 *
 * Le immagini stanno in /public/foto come WebP a 1600 e 800 px di larghezza:
 * sono scatti del lavoro vero, non rese o mockup, e la didascalia dice dove e
 * quando, perché è quello che le rende credibili.
 */
export function Photo({
  name,
  alt,
  caption,
  priority = false,
  /* Le proporzioni vere del file: servono a riservare lo spazio giusto prima
     che l'immagine arrivi, altrimenti la pagina salta mentre carica. */
  width = 1600,
  height = 1066,
}: {
  name: string;
  alt: string;
  caption?: string;
  priority?: boolean;
  width?: number;
  height?: number;
}) {
  return (
    <figure className={styles.figure}>
      <div className={styles.frame}>
        <Image
          src={`/foto/${name}-1600.webp`}
          alt={alt}
          width={width}
          height={height}
          sizes="(max-width: 900px) 100vw, 1200px"
          priority={priority}
          className={styles.img}
        />
      </div>
      {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
    </figure>
  );
}
