"use client";

import { useEffect, useState } from "react";
import styles from "./scoreboard.module.css";

const START_CLOCK = 504; // 08:24
const START_SHOT = 18;

function mmss(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
}

/**
 * Il tabellone dell'hero, che conta davvero: cronometro e 24 secondi di
 * possesso. Lo shot clock diventa corallo sotto i cinque secondi, come in
 * palestra. Con prefers-reduced-motion resta fermo.
 */
export function LiveScoreboard({
  label,
  period,
  fouls,
  timeouts,
  shot,
  home,
  guest,
  homePoints,
  guestPoints,
  foot,
}: {
  label: string;
  period: string;
  fouls: string;
  timeouts: string;
  shot: string;
  home: string;
  guest: string;
  homePoints: number;
  guestPoints: number;
  foot: React.ReactNode;
}) {
  const [clock, setClock] = useState(START_CLOCK);
  const [shotClock, setShotClock] = useState(START_SHOT);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setClock((t) => (t > 0 ? t - 1 : START_CLOCK));
      setShotClock((s) => (s > 0 ? s - 1 : 24));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className={styles.board} role="img" aria-label={label}>
      <div className={styles.grid}>
        <div className={styles.team}>
          <div className={styles.name}>{home}</div>
          <div className={styles.points}>{homePoints}</div>
          <div className={styles.meta}>
            <span>
              {fouls} <b>3</b>
            </span>
            <span className={styles.sep}>·</span>
            <span>
              {timeouts} <b>2</b>
            </span>
          </div>
        </div>

        <div className={styles.centre}>
          <div className={styles.period}>{period}</div>
          <div className={styles.clock}>{mmss(clock)}</div>
          <div className={shotClock <= 5 ? `${styles.shot} ${styles.shotLow}` : styles.shot}>
            <span>{shot}</span>
            <b>{shotClock < 10 ? `0${shotClock}` : shotClock}</b>
          </div>
        </div>

        <div className={`${styles.team} ${styles.guest}`}>
          <div className={styles.name}>{guest}</div>
          <div className={styles.points}>{guestPoints}</div>
          <div className={styles.meta}>
            <span>
              {fouls} <b>4</b>
            </span>
            <span className={styles.sep}>·</span>
            <span>
              {timeouts} <b>1</b>
            </span>
          </div>
        </div>
      </div>

      <div className={styles.foot}>{foot}</div>
    </div>
  );
}
