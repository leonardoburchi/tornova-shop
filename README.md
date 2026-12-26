# Portale Tornova

Portale unico in italiano e inglese: le due landing di prodotto, lo shop, l'area clienti e il
backend di gestione. Progetto e decisioni in [docs/PROGETTO.md](docs/PROGETTO.md), regole visive
in [DESIGN.md](DESIGN.md).

## Cosa c'è adesso

Fase 0: l'impalcatura. Applicazione Next.js in piedi nelle due lingue, token del design system,
schema del database, autenticazione e il client del server licenze. Le pagine di prodotto, il
catalogo e il checkout arrivano nelle fasi dopo.

| Pezzo | Dove | Stato |
|---|---|---|
| Due lingue con slug tradotti | `src/i18n/`, `messages/` | fatto |
| Token del design system | `src/styles/tokens.css`, `src/app/globals.css` | fatto |
| Schema del database | `src/db/schema.ts` (17 tabelle) | fatto |
| Autenticazione | `src/lib/auth.ts` (Better Auth) | fatto, da collegare alle pagine |
| Client del server licenze | `src/lib/keygen.ts` | fatto, da collegare agli ordini |
| Home | `src/app/[locale]/page.tsx` | provvisoria |
| Landing LEDwall Manager | `src/app/[locale]/ledwall-manager/` | fatta |
| Landing Basket Scoreboard | `src/app/[locale]/basket-scoreboard/` | fatta |
| Catalogo dello shop | `src/app/[locale]/shop/`, `src/lib/catalog.ts` | fatto, **prezzi da mettere** |
| Carrello e checkout | `src/lib/cart.ts`, `src/lib/actions.ts` | fatto |
| IVA e verifica VIES | `src/lib/vat.ts` | fatto, **aliquote da controllare** |
| Pagamenti e webhook | `src/lib/stripe.ts`, `src/app/api/stripe/webhook/` | fatto, **servono le chiavi Stripe** |
| Coda e rilascio licenze | `src/lib/jobs.ts` | fatto, **servono le policy di Keygen** |
| Registrazione, accesso, verifica email | `src/app/[locale]/sign-in`, `sign-up`, `src/lib/email.ts` | fatto |
| Area clienti: licenze e ordini | `src/app/[locale]/account/` | fatto |
| Backend: cruscotto, prezzi, ordini, coda, licenze | `src/app/admin/` | fatto |
| Email: conferma, chiave di licenza, tabellone, scadenze | `src/lib/emails.ts`, `src/lib/jobs.ts` | fatto |
| Import dei tabelloni in admin, assegnazione tabellone dall'area clienti | — | da fare |

**La chiave intera non è nel database.** Vive su Keygen e nel messaggio che parte al momento
del rilascio: in archivio restano solo le ultime cifre. Per questo la mail parte dentro il
lavoro che crea la licenza, e per questo un lavoro ritentato non ne rilascia una seconda —
`license.order_line_id` è unico.

Il battito quotidiano (promemoria di scadenza a 30, 7 e 1 giorno, più i lavori arretrati) va
chiamato da cron sul VPS:

```bash
0 7 * * * curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://tornova.example/api/cron
```

Il backend sta su `/admin`, fuori dal routing delle lingue perché è interno e solo in italiano.
Ci entra chi ha il ruolo `admin` o `staff`: ci si registra dal sito come tutti, poi

```bash
npm run admin:make -- indirizzo@esempio.it
```

I prezzi si mettono da `/admin/prezzi` e valgono subito, anche per le pagine già aperte: il
blocco `PREZZI` nel seed serve solo al primo riempimento.

Senza `RESEND_API_KEY` le email non partono: in sviluppo finiscono nel log del server, col
link cliccabile; in produzione l'invio fallisce con un errore, invece di far finta.

Autotest del percorso d'acquisto (solo in sviluppo), che controlla IVA, webhook ripetuti e
doppio pagamento: `curl http://localhost:3000/api/dev/selftest`.

**I prezzi sono tutti a 0** e lo shop scrive «prezzo da definire». Si riempiono dal blocco
`PREZZI` in cima a [`src/db/seed.ts`](src/db/seed.ts), che è l'unico posto dove stanno.

In [`design/`](design) restano i due prototipi HTML da cui sono nate le landing. **Non sono più
la versione buona**: valgono come riferimento visivo, e se una landing cambia si cambia il
codice, non il prototipo.

## Primo avvio

```bash
cp .env.example .env     # poi riempi BETTER_AUTH_SECRET e KEYGEN_TOKEN
npm install
docker compose --env-file .env up -d mysql
npm run db:push          # crea le tabelle nel database di sviluppo
npm run db:seed          # riempie il catalogo
npm run dev
```

Il seed legge i tabelloni dai `board.json` dei pacchetti (`CUSTOM_BOARDS_DIR`): titoli,
descrizioni, punti di forza, FAQ e testi SEO arrivano da lì già in italiano e in inglese. È in
piccolo quello che farà l'import dei tabelloni in admin.

Il sito è su <http://localhost:3000>: la radice reindirizza a `/it` o a `/en` secondo le lingue
preferite del browser.

Il segreto delle sessioni si genera così:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm run dev` | sviluppo con ricaricamento a caldo |
| `npm run build` | build di produzione (output `standalone`) |
| `npm run typecheck` | solo il controllo dei tipi |
| `npm run db:generate` | scrive la migrazione SQL dalle modifiche a `schema.ts` |
| `npm run db:migrate` | applica le migrazioni |
| `npm run db:push` | allinea il database allo schema, senza migrazione (solo sviluppo) |
| `npm run db:studio` | sfoglia il database nel browser |

## Com'è fatto

| Pezzo | Scelta | Perché |
|---|---|---|
| Framework | Next.js 16, App Router, React Server Components | SSR per la SEO delle due lingue, un solo processo sul VPS |
| Lingue | next-intl | `/it` e `/en` con **slug tradotti**: `/it/shop/tabelloni` ↔ `/en/shop/scoreboards` |
| Database | MySQL 8.4 + Drizzle ORM | tipizzato, SQL leggibile, migrazioni nel repository |
| Autenticazione | Better Auth | email e password con verifica, sessioni su database, campi nostri (`locale`, `keygenUserId`) |
| Stile | Tailwind CSS 4 sui token del design system | nessuna libreria UI preconfezionata |
| Caratteri | next/font | Space Grotesk, Archivo e JetBrains Mono serviti dal nostro dominio, non da Google |

### I due modi

Il design system ha due palette, `sala` (chiaro) e `regia` (scuro), e la pagina sceglie quale
usare mettendo la classe su `<body>` o su una sezione. Nel portale il `<body>` è `sala` e le
landing mettono `regia` sulle proprie sezioni: lo si vede già nella home, dove l'apertura è scura
e lo shop è chiaro.

### Il server licenze

Keygen self-hosted su `license.blits.cloud` resta un servizio a parte: il portale lo chiama via
HTTPS. **Il token di amministratore vive solo come variabile d'ambiente del processo server**:
nessuna chiamata a Keygen parte dal browser.

`src/lib/keygen.ts` sostituisce gli script PowerShell di `CustomBoards`:
`grant-board.ps1` diventa `grantEntitlement()`, e la pubblicazione di un tabellone diventerà
`createRelease()` più l'upload dello zip.

Per LEDwall Manager **il prodotto su Keygen va ancora creato** e il suo id va scritto sia in
`.env` (`KEYGEN_PRODUCT_LEDWALL`) sia in `KeygenSettings.DefaultProductId` dentro l'app.

## Sul VPS

```bash
cp .env.example .env     # riempi tutto, compreso SITE_ADDRESS
docker compose --env-file .env up -d --build
```

Tre container: Caddy (TLS automatico, upload fino a 1 GB per gli zip dei tabelloni), l'app e
MySQL. Gli zip, le immagini e gli installatori stanno sul volume `/data`, non nell'immagine.

La build scarica i caratteri con `next/font`: serve rete durante `docker compose build`.

Da fare prima di andare in produzione: backup notturno del dump MySQL e di `/data` fuori dal VPS,
e la segnalazione degli errori.

## Struttura

```
src/
  app/[locale]/        le pagine, una cartella per rotta
  app/api/auth/        Better Auth
  components/          marchio, barra, piè di pagina, cambio lingua
  db/                  schema Drizzle e pool MySQL
  i18n/                rotte, slug tradotti, messaggi
  lib/                 autenticazione e client Keygen
  styles/tokens.css    i token del design system
messages/<lingua>/     i testi, un file per pagina
drizzle/               le migrazioni SQL
deploy/Caddyfile       il reverse proxy
design/                prototipi delle landing e file del marchio
docs/PROGETTO.md       il progetto del portale
DESIGN.md              le regole visive
```
