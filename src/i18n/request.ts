import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  /* Un file per pagina, non un unico JSON che cresce all'infinito.
     Un file nuovo si aggiunge qui e nelle due lingue insieme. */
  const [common, ledwall, scoreboard, shop, cart, account] = await Promise.all([
    import(`../../messages/${locale}/common.json`),
    import(`../../messages/${locale}/ledwall.json`),
    import(`../../messages/${locale}/scoreboard.json`),
    import(`../../messages/${locale}/shop.json`),
    import(`../../messages/${locale}/cart.json`),
    import(`../../messages/${locale}/account.json`),
  ]);

  return {
    locale,
    messages: {
      ...common.default,
      ...ledwall.default,
      ...scoreboard.default,
      ...shop.default,
      ...cart.default,
      ...account.default,
    },
    // Numeri, date e prezzi seguono la lingua della pagina, non il browser.
    formats: {
      number: {
        price: { style: "currency", currency: "EUR" },
      },
      dateTime: {
        short: { day: "numeric", month: "short", year: "numeric" },
      },
    },
  };
});
