import { defineRouting } from "next-intl/routing";

/**
 * Le due lingue sono alla pari. Gli slug si traducono: l'URL italiano e quello
 * inglese sono due indirizzi diversi dello stesso contenuto, legati da hreflang.
 * L'identificativo di un tabellone invece NON si traduce mai: è quello che
 * l'app conosce.
 */
export const routing = defineRouting({
  locales: ["it", "en"],
  defaultLocale: "it",
  localePrefix: "always",
  localeDetection: true,
  pathnames: {
    "/": "/",
    "/ledwall-manager": "/ledwall-manager",
    "/basket-scoreboard": "/basket-scoreboard",
    "/shop": "/shop",
    "/shop/software": "/shop/software",
    "/shop/boards": { it: "/shop/tabelloni", en: "/shop/scoreboards" },
    "/shop/boards/[board]": {
      it: "/shop/tabelloni/[board]",
      en: "/shop/scoreboards/[board]",
    },
    "/shop/hardware": "/shop/hardware",
    "/cart": { it: "/carrello", en: "/cart" },
    "/checkout": "/checkout",
    "/checkout/success": { it: "/checkout/grazie", en: "/checkout/thank-you" },
    "/account": { it: "/area-clienti", en: "/account" },
    "/account/licenses": { it: "/area-clienti/licenze", en: "/account/licences" },
    "/account/orders": { it: "/area-clienti/ordini", en: "/account/orders" },
    "/sign-in": { it: "/accedi", en: "/sign-in" },
    "/sign-up": { it: "/registrati", en: "/sign-up" },
    "/support": { it: "/supporto", en: "/support" },
    "/company": { it: "/azienda", en: "/company" },
    "/legal/terms": { it: "/legale/condizioni", en: "/legal/terms" },
    "/legal/privacy": { it: "/legale/privacy", en: "/legal/privacy" },
  },
});

export type Locale = (typeof routing.locales)[number];
export type AppPathname = keyof typeof routing.pathnames;
