/**
 * Riempie il catalogo di sviluppo.
 *
 *   node --env-file=.env src/db/seed.ts
 *
 * I tabelloni NON sono scritti qui: si leggono dai `board.json` dei pacchetti,
 * che portano già titolo, descrizione, punti di forza, FAQ e SEO in italiano e
 * in inglese. È in piccolo quello che farà l'import dei tabelloni in admin.
 *
 * ⚠️ I PREZZI QUI SOTTO SONO SEGNAPOSTO A ZERO. Nessuno li ha ancora decisi,
 * e inventarli sarebbe peggio che lasciarli vuoti: lo shop mostra «prezzo da
 * definire» finché restano a 0. Si riempiono tutti da questo unico blocco.
 */
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as s from "./schema.ts";

/* ------------------------------------------------------------------ */
/* I prezzi, in centesimi. 0 = da definire.                            */
/* ------------------------------------------------------------------ */
const PREZZI = {
  ledwallAnnuale: 0,
  scoreboardBase: 0,
  scoreboardAvanzata: 0,
  scoreboardExport: 0,
  scoreboardRemoto: 0,
  tabellone: 0, // lo stesso per tutti i tabelloni del catalogo
  consoleUsb: 0,
  sirenaRete: 0,
  stopLamp: 0,
};

const BOARDS_DIR =
  process.env.CUSTOM_BOARDS_DIR ??
  "D:/NoBackup/VSPRJ/scoreboard_dev/DesktopScoreboard/CustomBoards";

/* ------------------------------------------------------------------ */

type Loc = { it: string; en: string };
type MaybeLoc = string | Partial<Loc> | undefined;

/** Un campo del manifest può essere una stringa o una traduzione. */
function loc(value: MaybeLoc, fallback = ""): Loc {
  if (!value) return { it: fallback, en: fallback };
  if (typeof value === "string") return { it: value, en: value };
  const it = value.it ?? value.en ?? fallback;
  const en = value.en ?? value.it ?? fallback;
  return { it, en };
}

function locList(values: MaybeLoc[] | undefined): { it: string[]; en: string[] } {
  const out = { it: [] as string[], en: [] as string[] };
  for (const v of values ?? []) {
    const l = loc(v);
    out.it.push(l.it);
    out.en.push(l.en);
  }
  return out;
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL non impostata.");
  const pool = mysql.createPool({ uri: url });
  const db = drizzle(pool, { schema: s, mode: "default", casing: "snake_case" });

  console.log("Svuoto il catalogo…");
  await db.delete(s.productMedia);
  await db.delete(s.productTranslation);
  await db.delete(s.variant);
  await db.delete(s.board);
  await db.delete(s.product);

  /* ---------------- software ---------------- */

  const software = [
    {
      slug: "ledwall-manager",
      sku: "SW-LEDWALL",
      it: {
        name: "Tornova LEDwall Manager",
        tagline: "Media server per ledwall e proiezioni",
        short:
          "Stage in millimetri, pixel map automatiche, quattro uscite HDMI e timeline con i cue.",
      },
      en: {
        name: "Tornova LEDwall Manager",
        tagline: "Media server for LED walls and projection",
        short:
          "The stage in millimetres, automatic pixel maps, four HDMI outputs and a timeline with cues.",
      },
      keygenProductId: process.env.KEYGEN_PRODUCT_LEDWALL ?? null,
      variants: [
        {
          sku: "SW-LEDWALL-1Y",
          it: "Licenza annuale",
          en: "Yearly licence",
          price: PREZZI.ledwallAnnuale,
          entitlements: [] as string[],
        },
      ],
    },
    {
      slug: "basket-scoreboard",
      sku: "SW-SCOREBOARD",
      it: {
        name: "Tornova Basket Scoreboard",
        tagline: "Tabellone e cronometro per la pallacanestro",
        short:
          "Tre schermi, le console del tavolo, i tabelloni custom e il controllo remoto dal telefono.",
      },
      en: {
        name: "Tornova Basket Scoreboard",
        tagline: "Scoreboard and timing for basketball",
        short:
          "Three screens, the table consoles, custom scoreboards and remote control from a phone.",
      },
      keygenProductId: process.env.KEYGEN_PRODUCT_SCOREBOARD ?? null,
      variants: [
        {
          sku: "SW-SB-BASE",
          it: "Partita",
          en: "Game",
          price: PREZZI.scoreboardBase,
          entitlements: ["BASIC_GAME_MANAGEMENT"],
        },
        {
          sku: "SW-SB-ADV",
          it: "Partita avanzata",
          en: "Advanced game",
          price: PREZZI.scoreboardAvanzata,
          entitlements: ["BASIC_GAME_MANAGEMENT", "ADVANCED_GAME_MANAGEMENT"],
        },
        {
          sku: "SW-SB-EXPORT",
          it: "Export dati",
          en: "Data export",
          price: PREZZI.scoreboardExport,
          entitlements: ["REAL_TIME_DATA_EXPORT"],
        },
        {
          sku: "SW-SB-REMOTE",
          it: "Controllo remoto",
          en: "Remote control",
          price: PREZZI.scoreboardRemoto,
          entitlements: ["REMOTE_CONTROL"],
        },
      ],
    },
  ];

  for (const [i, sw] of software.entries()) {
    const id = randomUUID();
    await db.insert(s.product).values({
      id,
      kind: "software",
      slug: sw.slug,
      sku: sw.sku,
      status: "listed",
      sort: i,
    });
    await db.insert(s.productTranslation).values([
      {
        productId: id,
        locale: "it",
        name: sw.it.name,
        tagline: sw.it.tagline,
        shortDescription: sw.it.short,
      },
      {
        productId: id,
        locale: "en",
        name: sw.en.name,
        tagline: sw.en.tagline,
        shortDescription: sw.en.short,
      },
    ]);
    await db.insert(s.variant).values(
      sw.variants.map((v) => ({
        id: randomUUID(),
        productId: id,
        sku: v.sku,
        name: v.it,
        priceCents: v.price,
        durationMonths: 12,
        entitlements: v.entitlements,
        keygenProductId: sw.keygenProductId,
      })),
    );
    console.log(`software: ${sw.slug} (${sw.variants.length} piani)`);
  }

  /* ---------------- tabelloni, dai board.json ---------------- */

  if (!existsSync(BOARDS_DIR)) {
    console.warn(`Niente tabelloni: ${BOARDS_DIR} non esiste. Imposta CUSTOM_BOARDS_DIR.`);
  } else {
    const folders = readdirSync(BOARDS_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(join(BOARDS_DIR, d.name, "board.json")))
      .map((d) => d.name)
      .sort();

    let sort = 0;
    for (const folder of folders) {
      const manifest = JSON.parse(
        readFileSync(join(BOARDS_DIR, folder, "board.json"), "utf8"),
      );
      const shop = manifest.shop ?? {};
      const info = manifest.info ?? {};
      const entitlement: string | undefined = manifest.licensing?.entitlement;
      if (!entitlement) {
        console.warn(`salto ${folder}: nessun licensing.entitlement`);
        continue;
      }

      const title = loc(info.title, folder);
      const subtitle = loc(info.subtitle);
      const short = loc(info.shortDescription);
      const description = loc(info.description);
      const highlights = locList(info.highlights);
      const seoTitle = loc(shop.seoTitle);
      const seoDescription = loc(shop.seoDescription);
      const faq = (shop.faq ?? []).map((f: { question: MaybeLoc; answer: MaybeLoc }) => ({
        q: loc(f.question),
        a: loc(f.answer),
      }));

      const id = randomUUID();
      // shop.listed false = tabellone su misura: sta in catalogo ma nascosto.
      const listed = shop.listed !== false;

      await db.insert(s.product).values({
        id,
        kind: "board",
        slug: shop.slug ?? manifest.id,
        sku: shop.sku ?? null,
        status: listed ? "listed" : "hidden",
        collection: shop.collection ?? null,
        sort: sort++,
      });

      await db.insert(s.productTranslation).values(
        (["it", "en"] as const).map((l) => ({
          productId: id,
          locale: l,
          name: title[l],
          tagline: subtitle[l],
          shortDescription: short[l],
          description: description[l],
          highlights: highlights[l],
          faq: faq.map((f: { q: Loc; a: Loc }) => ({ question: f.q[l], answer: f.a[l] })),
          seoTitle: seoTitle[l] || null,
          seoDescription: seoDescription[l] || null,
        })),
      );

      await db.insert(s.variant).values({
        id: randomUUID(),
        productId: id,
        sku: shop.sku ?? `BOARD-${manifest.id}`.toUpperCase(),
        name: title.it,
        priceCents: PREZZI.tabellone,
        boardId: manifest.id,
        boardEntitlement: entitlement,
        entitlements: manifest.requirements?.appEntitlements ?? [],
      });

      await db.insert(s.board).values({
        id: manifest.id,
        entitlement,
        version: manifest.version ?? "0.0.0",
        manifest,
        zipPath: "",
        signatureOk: false,
        productId: id,
      });

      if (manifest.media?.cover) {
        await db.insert(s.productMedia).values({
          id: randomUUID(),
          productId: id,
          role: "cover",
          path: `${manifest.id}/${manifest.media.cover}`,
        });
      }

      console.log(
        `tabellone: ${manifest.id} ${manifest.version} — ${entitlement}${listed ? "" : " (nascosto)"}`,
      );
    }
  }

  /* ---------------- hardware ---------------- */
  /* Nomi e descrizioni dai prodotti veri; foto, pesi e prezzi mancano. */

  const hardware = [
    {
      slug: "console-usb",
      sku: "HW-CONSOLE-USB",
      price: PREZZI.consoleUsb,
      it: {
        name: "Console USB Tornova",
        tagline: "La consolle del tavolo",
        short:
          "Si collega via USB e trova da sola il PC del tabellone in rete, anche da un altro computer.",
      },
      en: {
        name: "Tornova USB console",
        tagline: "The scorer's table console",
        short:
          "Connects over USB and finds the scoreboard PC on the network by itself, even from another computer.",
      },
    },
    {
      slug: "sirena-di-rete",
      sku: "HW-SIRENA",
      price: PREZZI.sirenaRete,
      it: {
        name: "Sirena di rete",
        tagline: "Fine periodo e fine possesso",
        short:
          "Relè comandato via rete, con uscita 1 o 2 e ritardo regolabile in millisecondi dall'app.",
      },
      en: {
        name: "Network siren",
        tagline: "End of period and shot clock",
        short:
          "A network-driven relay, with output 1 or 2 and a delay adjustable in milliseconds from the app.",
      },
    },
    {
      slug: "stop-lamp",
      sku: "HW-STOPLAMP",
      price: PREZZI.stopLamp,
      it: {
        name: "Stop lamp",
        tagline: "Le luci del tabellone",
        short:
          "Due canali su relè, comandati dagli eventi della partita e via OSC verso host e porta.",
      },
      en: {
        name: "Stop lamp",
        tagline: "The backboard lights",
        short:
          "Two relay channels, driven by game events and over OSC to a host and port.",
      },
    },
  ];

  for (const [i, hw] of hardware.entries()) {
    const id = randomUUID();
    await db.insert(s.product).values({
      id,
      kind: "hardware",
      slug: hw.slug,
      sku: hw.sku,
      status: "listed",
      sort: i,
    });
    await db.insert(s.productTranslation).values(
      (["it", "en"] as const).map((l) => ({
        productId: id,
        locale: l,
        name: hw[l].name,
        tagline: hw[l].tagline,
        shortDescription: hw[l].short,
      })),
    );
    await db.insert(s.variant).values({
      id: randomUUID(),
      productId: id,
      sku: hw.sku,
      name: hw.it.name,
      priceCents: hw.price,
      stock: 0,
    });
    console.log(`hardware: ${hw.slug}`);
  }

  const zero = Object.values(PREZZI).filter((p) => p === 0).length;
  if (zero > 0) {
    console.log(`\n⚠️  ${zero} prezzi su ${Object.keys(PREZZI).length} sono ancora a 0.`);
    console.log("   Lo shop mostrerà «prezzo da definire» finché restano così.");
  }

  await pool.end();
}

main().then(
  () => console.log("\nFatto."),
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
