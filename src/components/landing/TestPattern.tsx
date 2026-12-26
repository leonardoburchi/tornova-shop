"use client";

import { useEffect, useRef } from "react";
import styles from "./testpattern.module.css";

const COLORS = ["var(--q-amber)", "var(--q-coral)", "var(--q-green)", "var(--q-blue)"];
const CELL = 48;
const ROWS = 11;
const COUNT = 22;

/**
 * Il test pattern dell'app: alcune celle della griglia si accendono in sequenza
 * nei quattro colori delle uscite e poi restano appena visibili.
 *
 * Sta solo nella metà destra, perché sul testo la griglia si legge peggio, e
 * non c'è sotto i 900 px. Le celle nascono nel browser: con il server darebbero
 * un'idratazione diversa a ogni richiesta.
 */
export function TestPattern() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    const seeds = Array.from({ length: COUNT }, (_, n) => {
      const cell = document.createElement("i");
      cell.style.background = COLORS[n % COLORS.length];
      cell.style.top = `${Math.floor(Math.random() * ROWS) * CELL}px`;
      cell.style.animationDelay = `${(Math.random() * 9).toFixed(2)}s`;
      el.appendChild(cell);
      return { cell, x: Math.random() };
    });

    const layout = () => {
      const cols = Math.ceil(el.offsetWidth / CELL);
      const first = Math.ceil(cols * 0.52);
      const span = Math.max(1, cols - first);
      for (const s of seeds) {
        s.cell.style.left = `${(first + Math.floor(s.x * span)) * CELL}px`;
      }
    };

    layout();
    window.addEventListener("resize", layout);
    return () => {
      window.removeEventListener("resize", layout);
      for (const s of seeds) s.cell.remove();
    };
  }, []);

  return <div ref={host} className={styles.pattern} aria-hidden="true" />;
}
