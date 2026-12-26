# Tornova — design system

Regole visive del portale. Ogni pagina usa questi token per nome, mai valori scritti a mano.
I valori vengono dal tema dell'app LEDwall Manager (`Themes/Tornova.xaml`), così il sito e il
software parlano la stessa lingua; dove il web ha bisogni diversi (contrasto del testo) il
documento lo dice e spiega perché.

Token eseguibili per il codice: [`design/tokens.css`](design/tokens.css).
Sistema navigabile con le anteprime vive dei componenti:
<https://claude.ai/artifact/XMD4Uk4SqErvbvHQvPUvg7> (è privato: finché non lo condividi dal
menu Share della pagina, lo apri solo tu).

---

## 1. L'idea: la regia e la sala

Tornova fa due cose: **manda luce su un muro** e **mostra un punteggio a un palazzetto**.
Il sito ha quindi due modi dello stesso sistema, non due stili diversi:

| Modo | Dove | Fondo | Carattere |
|---|---|---|---|
| **Regia** (scuro) | home, le due landing, schede dei tabelloni, area tecnica, admin | `#0B1526` | il buio della postazione, i colori di stato, i numeri in monospazio |
| **Sala** (chiaro) | shop, carrello, checkout, account, supporto, pagine legali | `#FFFFFF` / `#F4F6FA` | carta, lettura lunga, tabelle, prezzi |

Il passaggio dall'uno all'altro è una scelta di pagina, non un interruttore per l'utente: la
landing è sempre scura, il checkout è sempre chiaro. L'utente può comunque forzare il tema dal
piè di pagina, e `prefers-color-scheme` decide per le pagine neutre.

### Tre segni ricorrenti

Solo tre, usati sempre allo stesso modo. Sono tutti presi dal prodotto, nessuno è decorazione.

1. **La griglia dei cabinet.** Una griglia tecnica da 48 px, linee da 1 px, visibile ma quieta.
   È la pixel map: il modo in cui LEDwall Manager vede un muro di LED. Le celle si possono
   "accendere" nei quattro colori del logo. Sostituisce qualunque sfondo sfumato.
2. **Il binario di stato.** Una barra da 3 px sul lato sinistro di schede, avvisi e blocchi
   importanti, colorata secondo lo stato: blu accento, verde in onda, ambra pronto, corallo
   stop. È la barra di trasporto dell'app. Sostituisce le ombre: le schede sono piatte, 1 px di
   bordo e un binario.
3. **La stella a quattro punte.** Il simbolo del marchio, in piccolo: punto elenco, separatore
   di percorso, cella accesa della griglia, cursore del carosello. In grande solo una volta per
   pagina, come ritaglio.

### Il test pattern

L'app ha un *test pattern* vero — griglia, cabinet numerati, barre colore, linea in movimento,
e le quattro uscite nei quattro colori del logo. L'animazione dell'hero è quella: le celle si
accendono in sequenza come quando si verificano le uscite. Non è un effetto inventato per il
sito, è una cosa che il prodotto fa davvero.

---

## 2. Colore

Ruolo sempre dichiarato. Chi usa l'app ritrova gli stessi significati.

### Neutri — modo regia (scuro)

| Token | Valore | Ruolo |
|---|---|---|
| `--bg` | `#0B1526` | fondo della pagina |
| `--bg-panel` | `#101E35` | barre, piè di pagina, pannelli |
| `--bg-card` | `rgba(22,50,92,.55)` | schede sopra la griglia |
| `--bg-raised` | `#16325C` | blu notte del logo: superfici in rilievo, righe selezionate |
| `--border` | `#243A5E` | bordi, linee della griglia |
| `--border-strong` | `#30507E` | bordi dei campi, separatori forti |
| `--text` | `#FFFFFF` | testo primario — 18,3:1 |
| `--text-2` | `#8FA0B8` | testo secondario — 6,9:1 |
| `--text-3` | `#6B7A94` | 4,2:1 — **solo** testo grande, disattivato o decorativo |

### Neutri — modo sala (chiaro)

| Token | Valore | Ruolo |
|---|---|---|
| `--bg` | `#F4F6FA` | fondo della pagina |
| `--bg-panel` | `#FFFFFF` | schede, tabelle, moduli |
| `--bg-card` | `#FFFFFF` | schede |
| `--bg-raised` | `#E6ECF5` | intestazioni di tabella, righe alterne |
| `--border` | `#D5DCE8` | bordi |
| `--border-strong` | `#B9C4D6` | bordi dei campi |
| `--text` | `#16325C` | testo primario — 11,4:1 |
| `--text-2` | `#5A6B86` | testo secondario — 5,4:1 |
| `--text-3` | `#8FA0B8` | 2,7:1 — **solo** decorativo e disattivato |

> **Perché `--text-2` cambia valore fra app e sito.** L'app usa `#6B7A94` anche sul chiaro:
> sul web non arriva a 4,5:1 su bianco, quindi il testo secondario chiaro diventa `#5A6B86`.
> Stessa famiglia, stessa sensazione, contrasto a norma.

### Azione e stato

I quattro archi del logo sono i quattro stati. Non si usano mai per decorare.

| Token | Scuro | Chiaro | Ruolo |
|---|---|---|---|
| `--accent` | `#378ADD` | `#2A72BE` | pulsante principale, campo a fuoco |
| `--accent-link` | `#378ADD` | `#185FA5` | testo del collegamento (6,5:1 su bianco) |
| `--accent-weak` | `rgba(55,138,221,.16)` | `rgba(55,138,221,.12)` | selezione, fondo del campo a fuoco |
| `--live` | `#1D9E75` | `#0F6B4F` | in onda, confermato, disponibile, pagato |
| `--standby` | `#EF9F27` | `#8A5A0B` | pronto, in attesa, licenza in scadenza |
| `--alert` | `#D85A30` | `#A33C15` | errore, scaduto, esaurito |
| `--on-status` | `#0B1526` | `#0B1526` | testo sopra una pastiglia piena di colore di stato |

Le pastiglie piene usano il colore acceso in tutti e due i temi con testo `#0B1526`; il testo
colorato su fondo chiaro usa la colonna "Chiaro", che è l'unica a norma.

### Il quartetto

`#EF9F27` ambra · `#D85A30` corallo · `#1D9E75` verde · `#378ADD` blu — nell'ordine degli archi
del logo. Si usano insieme **solo** per: le celle accese della griglia, le quattro uscite video,
i grafici dell'admin e i quattro passi di un percorso. Mai come sfumatura, mai due accostati a
caso.

### Vietato

Sfumatura viola-blu; vetro smerigliato; macchie sfocate; testo con sfumatura; ombre colorate;
un quinto colore.

---

## 3. Tipografia

Tre famiglie, ognuna con un compito netto.

| Token | Famiglia | Uso |
|---|---|---|
| `--font-display` | **Space Grotesk** 500/700 | marchio, titoli h1–h3, numeri grandi. È già il font del marchio nell'app |
| `--font-sans` | **Archivo** 400/500/600 | tutto il testo, i pulsanti, i moduli. È la stessa famiglia del tabellone `classic-arena`: il sito e il catalogo si somigliano |
| `--font-mono` | **JetBrains Mono** 400/500 | timecode, risoluzioni, SKU, chiavi di licenza, prezzi in tabella, specifiche. Equivalente web di Cascadia Mono dell'app |

Tutti e tre con licenza libera (OFL / Apache), serviti dal nostro dominio: niente chiamata a
Google al caricamento della pagina.

### Scala

| Token | Dimensione / interlinea | Crenatura | Uso |
|---|---|---|---|
| `--t-4xl` | 80 / 80 | −0.03em | hero, solo desktop, una volta per pagina |
| `--t-3xl` | 56 / 58 | −0.025em | h1 |
| `--t-2xl` | 40 / 44 | −0.02em | h2, numeri dei dati |
| `--t-xl` | 28 / 34 | −0.01em | h3, titolo di pagina (come l'app: 28, medio) |
| `--t-lg` | 21 / 30 | 0 | occhiello, testo introduttivo |
| `--t-md` | 18 / 28 | 0 | testo lungo delle landing |
| `--t-base` | 16 / 26 | 0 | testo, moduli |
| `--t-sm` | 14 / 20 | 0 | didascalie, etichette, tabelle |
| `--t-xs` | 12 / 16 | +0.06em | sopratitoli in maiuscoletto, badge |

Sotto i 900 px la scala si accorcia: `--t-4xl` sparisce, `--t-3xl` → 40, `--t-2xl` → 32.
Testo mai sotto i 16 px. Riga lunga 60–75 caratteri (`--measure: 68ch`).

I numeri sono sempre tabulari (`font-variant-numeric: tabular-nums`): prezzi, punteggi e
timecode non devono ballare.

---

## 4. Spazio e misure

Scala da 4: `4 8 12 16 24 32 48 64 96 128 160`. Niente valori fuori scala.

| Token | Valore | Uso |
|---|---|---|
| `--container` | 1200 px | larghezza del contenuto |
| `--container-wide` | 1440 px | griglie di prodotti, anteprime 16:9 |
| `--measure` | 68ch | larghezza massima di un blocco di testo |
| `--gutter` | 24 px / 16 px sotto 640 | margine laterale |
| `--section` | 128 px desktop, 64 px mobile | spazio fra sezioni |
| `--cell` | 48 px | passo della griglia dei cabinet |

Le sezioni non sono tutte centrate. L'allineamento a sinistra è il default; il centro si usa solo
per i blocchi di chiusura (una frase, un pulsante).

---

## 5. Forma e profondità

Apparecchiature, non bolle di sapone.

| Token | Valore | Uso |
|---|---|---|
| `--r-xs` | 2 px | pastiglie piccole, celle |
| `--r-sm` | 4 px | pulsanti, campi |
| `--r-md` | 8 px | schede, pannelli |
| `--r-lg` | 12 px | finestre di dialogo, anteprime |
| `--r-pill` | 999 px | solo badge e filtri |

**Ombre: nessuna nel modo regia.** Il rilievo si fa con `--bg-raised` e `--border`.
Nel modo sala due sole ombre, e solo per ciò che galleggia davvero:
`--shadow-1: 0 1px 2px rgba(22,50,92,.08)` (scheda sollevata al passaggio del mouse) e
`--shadow-2: 0 8px 24px rgba(22,50,92,.12)` (menu, finestre di dialogo).

**Movimento**: `--ease: cubic-bezier(.2,0,0,1)`, durate `120ms` (stati), `200ms` (pannelli),
`320ms` (entrate in pagina). Meccanico, mai elastico. Niente parallasse. Tutto si ferma con
`prefers-reduced-motion`, compreso il test pattern dell'hero.

---

## 6. Componenti

### Pulsanti

| Variante | Riposo | Passaggio | Fuoco | Disattivato |
|---|---|---|---|---|
| **Principale** | fondo `--accent`, testo `#FFF`, raggio 4 | fondo più chiaro di un passo | contorno 2 px `--accent` scostato di 2 px | opacità .45, cursore normale |
| **Secondario** | trasparente, bordo `--border-strong`, testo `--text` | bordo `--accent`, testo `--accent-link` | come sopra | come sopra |
| **Quieto** | solo testo `--accent-link` | sottolineato | come sopra | come sopra |
| **Pericolo** | fondo `--alert`, testo `#0B1526` | — | — | — |

Altezza 44 px (40 px per quelli compatti), spaziatura interna 16/24, carattere Archivo 500.
Il fuoco è **sempre** visibile, anche col mouse: serve per l'accessibilità e per chi lavora in
regia con la tastiera.

### Collegamenti

`--accent-link`, sottolineatura con `text-underline-offset: 3px` e spessore 1 px; al passaggio
diventa 2 px. Nel testo lungo i collegamenti sono sempre sottolineati, non solo colorati.

### Campi

Altezza 44 px, bordo 1 px `--border-strong`, fondo `--bg-panel`, raggio 4. A fuoco: bordo
`--accent` e alone `--accent-weak` da 3 px. Errore: bordo `--alert` e messaggio sotto, mai solo
il colore. Etichetta sempre sopra il campo, mai solo come segnaposto.

### Schede

Fondo `--bg-card`, bordo 1 px `--border`, raggio 8, **binario di stato** da 3 px a sinistra
quando la scheda ha uno stato. Nessuna ombra nel modo regia. Al passaggio: bordo
`--border-strong`, nessun ingrandimento.

### Scheda tabellone

È il componente più importante dello shop. Anteprima 16:9 in alto con **il tabellone vero** in
`<iframe>` (`?demo=1&fit=1&lang=<lingua>&decor=1`), caricata solo quando entra nello schermo e
animata solo al passaggio del mouse o al tocco; sotto, titolo in Space Grotesk, collezione in
maiuscoletto, due o tre badge presi da `classification`, prezzo in monospazio. Le schede dei
tabelloni natalizi non cambiano stile: è il tabellone dentro a essere diverso.

### Navigazione

Barra alta 64 px, fondo `--bg-panel` con 1 px di bordo sotto, marchio a sinistra, voci al
centro-sinistra, carrello e account a destra. **Il cambio lingua è testo — `IT / EN` — mai una
bandiera**: le bandiere sono paesi, non lingue, e un portale che vende nel mondo non manda un
inglese sulla bandiera del Regno Unito. Sticky, si condensa a 52 px scorrendo.

### Piè di pagina

Modo regia anche nelle pagine chiare: chiude il sito con il fondo scuro. Quattro colonne, il
quartetto di colori come filetto da 3 px in cima, dati societari e partita IVA, scelta lingua e
tema, stato del servizio.

### Tabelle e dati

Intestazione `--bg-raised`, testo `--t-sm` in maiuscoletto, numeri in monospazio allineati a
destra, righe separate da 1 px `--border`, nessuna riga a zebra nel modo regia.

### Badge e pastiglie

`--t-xs` maiuscoletto, raggio pieno, 2/10 di spaziatura. Stato pieno: fondo colore,
testo `--on-status`. Stato quieto: fondo trasparente, bordo e testo del colore (nella variante
scura del tema chiaro).

---

## 7. Immagini e icone

**Icone: Phosphor**, peso Regular a 20/24 px, Bold solo dentro i pulsanti pieni. Scelto perché
Lucide è ormai la firma di ogni sito generato. Mai emoji al posto di un'icona.

**Fotografie**: palazzetti, regie, mani sulla console, il laboratorio. Vere, scattate da voi,
con luce dura e contrasto alto. Mai foto stock di gente che sorride davanti a un portatile.
Le foto di contorno si trattano in bicromia blu notte + un colore del quartetto; le foto di
prodotto restano a colori pieni.

**Schermate**: a grandezza reale, tagliate a filo del contenitore, mai dentro un portatile che
galleggia. Se serve una cornice, è quella vera del monitor.

**Il marchio**: i file ufficiali stanno in [`design/logo/`](design/logo) — marchio chiaro,
scuro e mono, i due lockup (con payoff e con `tornova.app`) e la favicon. Si usano quelli, mai
un ridisegno. La stella non si ruota, non si deforma, non prende sfumature; su fondo scuro è
bianca, su fondo chiaro è `#16325C`. Spazio libero intorno pari a metà della sua altezza,
misura minima 24 px. Dove il marchio deve seguire il tema si mette in linea
`tornova-marchio-mono.svg`, che eredita `currentColor`.

---

## 8. Due lingue

- Il tedesco e l'inglese sono più lunghi dell'italiano: i pulsanti e le voci di menu non hanno
  larghezza fissa, i titoli sono provati con il testo più lungo delle due lingue.
- Prezzi, date e numeri seguono la lingua della pagina (`Intl`), non le impostazioni del browser.
- `hreflang` fra le due versioni su ogni pagina, e `x-default` sull'inglese.
- Gli slug si traducono (`/it/shop/tabelloni/...`, `/en/shop/scoreboards/...`); l'`id` del
  tabellone resta lo stesso in tutte e due, perché è quello che l'app conosce.

## 9. Accessibilità — la soglia, non l'aspirazione

- Testo 4,5:1, testo grande e icone 3:1. I token sopra sono già verificati; se ne nasce uno
  nuovo, si misura prima di usarlo.
- Il colore non è mai l'unica informazione: accanto allo stato c'è sempre una parola o un'icona.
- Fuoco visibile su tutto, ordine di tabulazione uguale all'ordine visivo.
- Bersagli da toccare almeno 44 × 44 px.
- Le anteprime animate dei tabelloni si fermano con `prefers-reduced-motion` e hanno un comando
  per fermarle a mano.

---

## 10. Da decidere

- **Il payoff**: il lockup porta «tutti i tornei, un'unica piattaforma», che non descrive né
  LEDwall Manager né Basket Scoreboard. Resta il motto dell'azienda, o il portale ne vuole uno
  suo? Finché non è deciso il sito usa il marchio senza payoff.
- **Il dominio**: esiste un lockup `tornova.app`. È quello del portale, o `tornova.app` è
  un'altra cosa e lo shop sta altrove?
- **Archivo o altro per il testo**: Archivo lega il sito ai tabelloni, ma se il marchio ha già
  un carattere istituzionale diverso vince quello.
- **Le fotografie**: quelle della Coppa Italia LNP 2025 al PalaDozza sono in
  [`public/foto`](public/foto) e stanno nelle due landing. Mancano ancora il laboratorio, i
  ritratti per la pagina Azienda e le foto di prodotto dell'hardware su fondo neutro, che lo
  shop non può pubblicare senza.
- **Niente schermi con errori a vista.** Prima di usare uno scatto con un monitor acceso si
  guarda al 100%: una foto scartata aveva il pannello errori del browser pieno di righe rosse.
  E niente interfacce di altri programmi.
