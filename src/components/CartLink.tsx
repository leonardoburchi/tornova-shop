"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/**
 * Il carrello nella barra. Il numero arriva da una fetch dopo il caricamento,
 * così le landing restano pagine statiche.
 */
export function CartLink() {
  const t = useTranslations("Cart");
  const [count, setCount] = useState<number | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    let alive = true;
    fetch("/api/cart/count", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d && typeof d.count === "number") setCount(d.count);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname]);

  return (
    <Link
      href="/cart"
      className="inline-flex h-9 flex-none items-center gap-2 rounded-sm px-2 text-sm text-ink-2 no-underline hover:text-ink"
    >
      {t("title")}
      {count !== null && count > 0 && (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-pill bg-accent px-1.5 font-mono text-[11px] text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
