/**
 * Il marchio Tornova. I file ufficiali stanno in design/logo; questa è la
 * versione in linea, perché la stella segua il colore del testo e gli archi
 * restino quelli del quartetto. Non si ruota, non si deforma, minimo 24 px.
 */
export function Logo({
  size = 28,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" strokeWidth="7.5" strokeLinecap="round">
        <path d="M79.231 56.749 A30 30 0 0 1 56.749 79.231" stroke="var(--q-blue)" />
        <path d="M43.251 79.231 A30 30 0 0 1 20.769 56.749" stroke="var(--q-green)" />
        <path d="M20.769 43.251 A30 30 0 0 1 43.251 20.769" stroke="var(--q-amber)" />
        <path d="M56.749 20.769 A30 30 0 0 1 79.231 43.251" stroke="var(--q-coral)" />
      </g>
      <path
        d="M50 8 Q56 44 92 50 Q56 56 50 92 Q44 56 8 50 Q44 44 50 8 Z"
        fill="var(--logo-star)"
      />
    </svg>
  );
}

/** La sola stella, per punti elenco, celle accese e separatori. */
export function Star({ size = 11, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M50 8 Q56 44 92 50 Q56 56 50 92 Q44 56 8 50 Q44 44 50 8 Z"
        fill="currentColor"
      />
    </svg>
  );
}
