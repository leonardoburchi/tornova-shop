# Portale Tornova — progetto

Portale unico, in italiano e inglese, per i prodotti Tornova: due landing di prodotto, uno
shop che vende software a licenza, tabelloni custom e hardware, un'area clienti collegata a
Keygen e un backend di gestione.

Questo documento è la base di lavoro: decisioni prese, architettura, fasi. Si aggiorna mentre
si costruisce.

---

## 1. Principi

- **Una sola applicazione**, non tre siti cuciti insieme: landing, shop, area clienti e admin
  condividono sessione, carrello, catalogo e design system.
- **Italiano e inglese alla pari**: non una traduzione appiccicata, ma due versioni complete
  con URL propri (`/it/...`, `/en/...`), `hreflang` e contenuti tradotti fino alle schede prodotto.
- **Il portale sostituisce il lavoro manuale**: oggi un tabellone si pubblica con
  `publish-pack.ps1` e si vende con `grant-board.ps1` lanciati a mano. Dopo, lo fa lo shop.
- **Tornova è italiana e parla al mondo**: lo si dimostra con la sostanza (laboratorio, persone,
  assistenza, spedizioni ovunque, due lingue), non con una bandierina.

## 2. Decisioni prese

| Tema | Scelta |
|---|---|
| Impianto | Next.js su misura, App Router, TypeScript |
| Database | MySQL 8.4 LTS |
| Pagamenti | Stripe |
| Fatture | emesse a mano col gestionale; il portale raccoglie e prepara i dati |
| Hosting | VPS proprio, accanto a `license.blits.cloud`, in Docker |
| Admin | gestione prodotti, **tabelloni** (import e pubblicazione) e **licenze/clienti** |

## 3. Stack

Le versioni si fissano all'installazione prendendo l'ultima stabile; qui c'è l'impianto.

| Pezzo | Scelta | Perché |
|---|---|---|
| Framework | **Next.js** (App Router, React Server Components) | SSR per la SEO delle due lingue, server actions per checkout e admin, un solo processo da mettere su VPS (`output: standalone`) |
| Lingue | **next-intl** | routing `/it` e `/en`, messaggi per namespace, formattazione di numeri e date per locale |
| ORM | **Drizzle ORM** + drizzle-kit | tipizzato, SQL leggibile, ottimo su MySQL, migrazioni versionate nel repo |
| Autenticazione | **Better Auth** | email e password con verifica, magic link, sessioni su DB; si estende con il campo `keygen_user_id` |
| Pagamenti | **Stripe** (Checkout ospitato + webhook) | niente dati di carta sul nostro server, 3DS e SCA già gestiti |
| Stile | **Tailwind CSS** + componenti propri | nessuna libreria UI preconfezionata: la grafica non deve somigliare a nessun template |
| Email | servizio transazionale (Resend o Postmark) | la mail con la chiave di licenza **deve** arrivare: niente SMTP del VPS |
| Immagini | `next/image` con cache su disco | le gallerie dei tabelloni sono a 1920×1080 |
| Reverse proxy | Caddy (TLS automatico) | upload fino a 1 GB, certificati senza pensieri |
| Build e deploy | GitHub Actions → immagine Docker → `docker compose up` sul VPS | |

Niente CMS esterno: i testi delle landing stanno in file MDX versionati nel repo (si rivedono
con una pull request), i prodotti stanno in database.

## 4. Mappa del sito

Ogni pagina esiste in `/it/` e `/en/`. Gli slug si traducono.

```
/                         home: Tornova, i due prodotti, il laboratorio
/ledwall-manager          landing LEDwall Manager
/basket-scoreboard        landing Basket Scoreboard (ex Flima Timing and Show)
/shop                     catalogo
  /shop/software          licenze dei due programmi, piani e confronto
  /shop/tabelloni         i board pack, con filtri (stile, occasione, colore, sport)
  /shop/tabelloni/<slug>  scheda tabellone, con il tabellone VERO in anteprima animata
  /shop/hardware          console, sirene, stop lamp, accessori
  /shop/su-misura         tabellone su misura: richiesta di preventivo
/carrello  /checkout
/account                  licenze, scadenze, PC attivati, download, ordini, dati di fatturazione
/supporto                 documentazione, download, contatti
/azienda                  chi siamo, il laboratorio, perché italiano
/legale/*                 condizioni di vendita, privacy, cookie, recesso, licenza d'uso
/admin                    backend (solo italiano)
```

Il blog non è nella prima versione, ma la struttura dei contenuti lo prevede.

## 5. Modello dati

Tabelle principali (MySQL, nomi indicativi).

**Persone e anagrafiche**
- `users` — email, password, verifica, lingua preferita, `keygen_user_id`
- `sessions`, `verification_tokens` — Better Auth
- `addresses` — fatturazione e spedizione; per l'Italia **partita IVA, codice fiscale, codice
  destinatario SDI o PEC** (servono per le fatture a mano)

**Catalogo**
- `products` — `kind`: `software` | `board` | `hardware` | `bundle`; slug, SKU, stato, collezione
- `product_translations` — per `locale`: nome, sottotitolo, descrizione breve e lunga, highlights,
  FAQ, titolo e descrizione SEO
- `product_media` — copertina, galleria, icona, video; testo alternativo tradotto
- `variants` — il pezzo acquistabile, con prezzo in centesimi e valuta:
  - software → `keygen_policy_id`, durata (12 mesi), `entitlements[]`
  - tabellone → `board_id`, `entitlement`, entitlement richiesti all'app
  - hardware → giacenza, peso, dimensioni
- `boards` — un record per board pack: `board_id`, versione, manifest `board.json` completo,
  percorso dello zip, esito della firma, `keygen_release_id`, data di pubblicazione

**Vendite**
- `orders` — numero, stato, valuta, imponibile, IVA, totale, **regime IVA** (Italia, OSS,
  inversione contabile, esportazione), copia congelata dei dati di fatturazione e spedizione,
  riferimenti Stripe, numero e data della fattura emessa a mano
- `order_lines` — variante, quantità, prezzo unitario, aliquota, e nei tabelloni **la licenza a
  cui assegnare il diritto**
- `shipments` — corriere, tracking, data

**Licenze**
- `licenses` — specchio locale di Keygen: `keygen_license_id`, chiave mascherata, prodotto,
  policy, scadenza, stato, ultimo allineamento
- `license_events` — rilascio, rinnovo, diritto assegnato, PC liberato: chi, quando, con quale ordine

**Affidabilità**
- `webhook_events` — `event_id` univoco: un evento Stripe non si lavora due volte
- `jobs` — coda con tentativi ed errore: se Keygen non risponde, la licenza si rilascia al
  tentativo dopo e il cliente non resta senza

## 6. Integrazione Keygen

Server `license.blits.cloud`, account `52d1b4f1-f5b5-44f1-8d2f-109b958f71d3`.
Prodotto Scoreboard `c93a2bb9-d416-4aea-ab33-e2c37e9f2f0d`; **per LEDwall Manager va creato il
prodotto** e scritto in `KeygenSettings.DefaultProductId`.

Il token di amministratore vive **solo** come variabile d'ambiente del processo server. Nessuna
chiamata a Keygen parte dal browser.

**Registrazione** → si crea l'utente su Keygen e si salva `keygen_user_id`. Così tutte le licenze
di una persona stanno insieme, sul portale e sul server licenze.

**Acquisto di un software**
1. Stripe conferma il pagamento (webhook `checkout.session.completed`).
2. Si crea la licenza dalla policy del piano, legata all'utente Keygen, con scadenza a 12 mesi
   e `metadata.orderId`.
3. Si assegnano gli entitlement del piano (per esempio `ADVANCED_GAME_MANAGEMENT`).
4. Email con la chiave e le istruzioni di attivazione, nella lingua dell'ordine.

**Rinnovo** → si sposta la scadenza della licenza esistente: **la chiave non cambia** e il cliente
non deve riattivare i PC. Promemoria via email a 30, 7 e 1 giorno dalla scadenza.

**Acquisto di un tabellone** → al checkout il cliente sceglie a quale sua licenza assegnarlo (se ne
ha una sola, è già scelta). Dopo il pagamento si aggiunge l'entitlement `BOARD_*` alla licenza.
L'app scarica e installa il pacchetto da sola al riavvio o con *Controlla licenza*. Chi compra un
tabellone senza avere una licenza riceve l'ordine in attesa e lo assegna dall'area clienti.

**Area clienti** → licenze con scadenza e stato, PC attivati con la possibilità di **liberarne uno**
(oggi è assistenza fatta a mano), tabelloni posseduti, download degli installatori, storico ordini.

## 7. Backend di gestione

**Tabelloni** — è la funzione che fa risparmiare più tempo:
carichi lo zip firmato → si verifica la firma Ed25519 → si legge `board.json` → nascono il prodotto
e le traduzioni **già pronte** (titolo, sottotitolo, descrizione, highlights, FAQ e SEO sono già
bilingui nel manifest), la galleria si prende da `shop/` e la copertina da `cover.png` → si crea
l'entitlement se manca → si carica la release su Keygen e si pubblica → tu metti il prezzo e lo
rendi visibile. In pratica `build-pack.ps1` resta al suo posto, `publish-pack.ps1` entra qui.
I tabelloni con `shop.listed = false` (quelli su misura) si importano senza finire in catalogo.

**Licenze e clienti** — cercare per email, chiave o numero d'ordine; vedere scadenza, PC, diritti e
storico; estendere una scadenza, assegnare o togliere un `BOARD_*`, liberare un PC, rilasciare una
licenza di cortesia o di prova. Ogni azione finisce in `license_events` con il nome di chi l'ha fatta.

**Prodotti e prezzi** — software, hardware e bundle; prezzi, giacenze, traduzioni, immagini.

**Ordini** — stato, pagamento, spedizione, **esportazione dei dati per le fatture** (CSV o XML per
il gestionale): per ogni ordine ragione sociale, partita IVA, codice SDI o PEC, imponibile,
aliquota applicata e causale del regime.

**Cruscotto** — incassato, licenze attive, in scadenza nei 30 giorni, tabelloni più venduti.

## 8. Pagamenti, IVA e fatture

Stripe Checkout ospitato, in euro, con carte, Apple Pay, Google Pay e PayPal; bonifico per gli
ordini grandi e per le federazioni.

Le fatture le emetti tu col gestionale, quindi il portale deve **raccogliere tutto il necessario e
calcolare l'IVA giusta**:

| Cliente | Trattamento |
|---|---|
| Italia, privato o azienda | IVA 22% |
| UE, privato | IVA del paese del cliente (regime OSS) |
| UE, azienda con partita IVA valida | inversione contabile, IVA 0 — la partita IVA va verificata su VIES al checkout |
| Fuori UE | non imponibile; per l'hardware servono dazi e codice doganale |

Ogni ordine conserva il regime applicato e il motivo. Quando il lavoro a mano diventerà troppo,
si aggiungono Stripe Tax e un collegamento allo SDI senza rifare il checkout.

Da scrivere comunque: condizioni di vendita, licenza d'uso del software, informativa privacy e
cookie, e il **recesso**: 14 giorni per i beni fisici, rinuncia esplicita al recesso per il
software scaricabile al momento dell'acquisto.

## 9. Hardware

Console, sirene, stop lamp e accessori hanno un ciclo diverso dal software: giacenza, peso,
zone di spedizione (Italia, UE, resto del mondo), costo calcolato a peso con soglia di
spedizione gratuita, email con il tracking, resi. Stesso carrello e stesso checkout del software:
un ordine misto (licenza + console) resta un ordine solo, con due flussi dopo il pagamento.

## 10. Infrastruttura

```
VPS (Docker Compose)
├── caddy          TLS, upload fino a 1 GB
├── web            Next.js standalone
├── mysql          8.4 LTS, backup giornaliero fuori dal VPS
└── storage        /data: zip dei tabelloni, immagini, installatori
```

Separato, già esistente: `license.blits.cloud` (Keygen). Il portale lo chiama via HTTPS come un
servizio qualunque, così resta possibile spostarli su macchine diverse.

Ambienti: `staging` (dati finti, Stripe in test, Keygen di prova con `KEYGEN_URL`) e `production`.
Backup: dump MySQL e cartella `/data` ogni notte, con copia fuori sede. Log e segnalazione errori
(Sentry self-hosted o simile).

## 11. Direzione grafica

L'obiettivo dichiarato è **non sembrare un sito generato**. Tre scelte lo decidono.

**1. Il prodotto vero, non un mockup.** I tabelloni sono pagine HTML e hanno già i parametri
`demo=1`, `demo=last`, `autodemo=1..3`, `backdrop=1`, `decor=0`, `lang=it|en`. Nella scheda
prodotto gira **il tabellone vero**, animato, con dati di esempio e la lingua della pagina.
Nessun concorrente può imitarlo senza avere il prodotto. Per LEDwall Manager lo stesso principio:
una pixel map che si compone davvero mentre si scorre.

**2. I quattro colori del logo come sistema di segnalazione**, con lo stesso significato che
hanno nell'app — chi usa Tornova ritrova il suo linguaggio.

| Ruolo | Colore |
|---|---|
| Fondo | `#0B1526` |
| Pannelli | `#101E35` |
| Superfici, selezione | `#16325C` (blu notte del logo) |
| Bordi | `#243A5E` |
| Accento | `#378ADD` |
| In onda, confermato | `#1D9E75` |
| Pronto, avviso | `#EF9F27` |
| Stop, errore | `#D85A30` |
| Testo | `#FFFFFF` / `#8FA0B8` |

Tema chiaro per lo shop e le pagine di testo (`#FFFFFF` / `#F4F6FA`, testo `#16325C`), tema scuro
per le landing e l'area tecnica: è la differenza fra la sala e la regia.

**3. Tipografia e griglia.** Space Grotesk per titoli e marchio (è già il font del marchio), un
grottesco leggibile per il testo, un monospace per timecode, risoluzioni, SKU e numeri di
licenza. Griglia tipografica severa, di scuola italiana — Olivetti più che Silicon Valley:
colonne strette, numeri grandi, molto bianco, nessuna ombra morbida. Il simbolo della stella a
quattro punte diventa il segno ricorrente: punto elenco, cursore, pixel della griglia.

**L'italianità** passa da foto vere del laboratorio e dei palazzetti, dai nomi delle persone,
dall'assistenza in italiano e in inglese, da una pagina che racconta come nasce un tabellone.
Niente tricolore, niente "made in Italy" scritto in corsivo su una bandiera.

**Da evitare per decreto:** gradiente viola-blu, vetrino smerigliato, blob sfocati, tre colonne di
icone sottili tutte uguali, foto stock di gente che sorride davanti a un portatile, titoli del
tipo "Potenzia il tuo flusso di lavoro".

Prima di scrivere codice di interfaccia si fissa un `DESIGN.md` con colori, tipografia, spaziature,
raggi, ombre e componenti nei due temi, e lo si prova su una pagina sola.

## 12. Fasi

| Fase | Contenuto | Risultato visibile |
|---|---|---|
| 0 ✅ | Repo, Docker, MySQL, Drizzle, autenticazione, due lingue, `DESIGN.md` | scheletro in piedi (vedi [README](../README.md)) |
| 1 | Home, le due landing, azienda, legale, contatti, SEO e `hreflang` | il sito pubblico si può mostrare |
| 2 | Catalogo, schede prodotto, area clienti **in sola lettura** sulle licenze esistenti | i clienti di oggi vedono le loro licenze |
| 3 | Carrello, checkout Stripe, rilascio e rinnovo delle licenze software | si vende il software |
| 4 | Tabelloni: import dello zip, pubblicazione su Keygen, acquisto con assegnazione del diritto | si vendono i tabelloni, senza PowerShell |
| 5 | Hardware: giacenze, spedizioni, tracking | si vende tutto il catalogo |
| 6 | Admin completo, dati per le fatture, promemoria di scadenza, cruscotto | il portale si gestisce da solo |

Le fasi 1 e 2 possono uscire online prima che il checkout esista: la vetrina porta già valore.

## 13. Da decidere o da procurare

- **Domini**: uno solo (`tornova.it` con `/en`) o `tornova.it` + `tornova.com`? Dove resta
  `flimatiming` e come si reindirizza il traffico e la SEO esistente.
- **Logo in vettoriale** (SVG) e il manuale dei colori, se esiste.
- **Città e laboratorio**: nome del luogo, foto vere, persone.
- **Piani e prezzi**: cosa comprende ogni piano dei due software, prezzo del rinnovo, sconti
  per federazioni e rivenditori, prezzo dei tabelloni.
- **Policy Keygen** già esistenti: quali sono, quali entitlement ci sono oggi, come sono fatte
  le licenze dei clienti attuali (vanno importate nel portale).
- **Prodotto Keygen per LEDwall Manager**: da creare.
- **Catalogo hardware**: elenco, foto, schede tecniche, pesi, prezzi, giacenze, fornitori.
- **Testi legali** e dati societari (ragione sociale, partita IVA, REA).
- **Dominio per le email transazionali**, con SPF, DKIM e DMARC.
