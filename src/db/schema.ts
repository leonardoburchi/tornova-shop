/**
 * Modello dati del portale. Le colonne in database sono snake_case
 * (`casing: "snake_case"` in drizzle.config.ts), le proprietà qui camelCase.
 *
 * Gli importi sono sempre in centesimi, interi: niente virgola mobile sui soldi.
 */
import {
  boolean,
  datetime,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

const id = () => varchar({ length: 36 }).primaryKey();
const ref = (length = 36) => varchar({ length });

/* =====================================================================
   Persone — le quattro tabelle di Better Auth, più i nostri campi
   ===================================================================== */

export const user = mysqlTable(
  "user",
  {
    id: varchar({ length: 36 }).primaryKey(),
    name: varchar({ length: 255 }).notNull(),
    email: varchar({ length: 255 }).notNull(),
    emailVerified: boolean().notNull().default(false),
    image: text(),
    /** Lingua preferita: decide la lingua delle email e dell'ordine. */
    locale: mysqlEnum(["it", "en"]).notNull().default("it"),
    /** L'utente corrispondente sul server licenze: le sue licenze stanno lì. */
    keygenUserId: varchar({ length: 36 }),
    role: mysqlEnum(["customer", "staff", "admin"]).notNull().default("customer"),
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp().notNull().defaultNow().onUpdateNow(),
  },
  (t) => [uniqueIndex("user_email_idx").on(t.email)],
);

export const session = mysqlTable(
  "session",
  {
    id: varchar({ length: 36 }).primaryKey(),
    token: varchar({ length: 255 }).notNull(),
    userId: varchar({ length: 36 }).notNull(),
    expiresAt: timestamp().notNull(),
    ipAddress: varchar({ length: 64 }),
    userAgent: text(),
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp().notNull().defaultNow().onUpdateNow(),
  },
  (t) => [uniqueIndex("session_token_idx").on(t.token), index("session_user_idx").on(t.userId)],
);

export const account = mysqlTable(
  "account",
  {
    id: varchar({ length: 36 }).primaryKey(),
    accountId: varchar({ length: 255 }).notNull(),
    providerId: varchar({ length: 64 }).notNull(),
    userId: varchar({ length: 36 }).notNull(),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp(),
    refreshTokenExpiresAt: timestamp(),
    scope: text(),
    password: text(),
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp().notNull().defaultNow().onUpdateNow(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = mysqlTable(
  "verification",
  {
    id: varchar({ length: 36 }).primaryKey(),
    identifier: varchar({ length: 255 }).notNull(),
    value: text().notNull(),
    expiresAt: timestamp().notNull(),
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp().notNull().defaultNow().onUpdateNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/**
 * Indirizzi. Per l'Italia servono partita IVA, codice fiscale e codice
 * destinatario SDI o PEC: senza quelli la fattura non si emette.
 */
export const address = mysqlTable(
  "address",
  {
    id: id(),
    userId: ref().notNull(),
    kind: mysqlEnum(["billing", "shipping"]).notNull(),
    name: varchar({ length: 255 }).notNull(),
    company: varchar({ length: 255 }),
    vatNumber: varchar({ length: 32 }),
    taxCode: varchar({ length: 32 }),
    sdiCode: varchar({ length: 16 }),
    pec: varchar({ length: 255 }),
    street: varchar({ length: 255 }).notNull(),
    street2: varchar({ length: 255 }),
    city: varchar({ length: 128 }).notNull(),
    zip: varchar({ length: 16 }).notNull(),
    province: varchar({ length: 64 }),
    country: varchar({ length: 2 }).notNull(),
    phone: varchar({ length: 32 }),
    isDefault: boolean().notNull().default(false),
    createdAt: timestamp().notNull().defaultNow(),
  },
  (t) => [index("address_user_idx").on(t.userId)],
);

/* =====================================================================
   Catalogo
   ===================================================================== */

export const product = mysqlTable(
  "product",
  {
    id: id(),
    kind: mysqlEnum(["software", "board", "hardware", "bundle"]).notNull(),
    slug: varchar({ length: 128 }).notNull(),
    sku: varchar({ length: 64 }),
    status: mysqlEnum(["draft", "listed", "hidden", "archived"]).notNull().default("draft"),
    collection: varchar({ length: 64 }),
    sort: int().notNull().default(0),
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp().notNull().defaultNow().onUpdateNow(),
  },
  (t) => [uniqueIndex("product_slug_idx").on(t.slug), index("product_kind_idx").on(t.kind)],
);

/** Un record per lingua: i testi dei tabelloni arrivano già bilingui da board.json. */
export const productTranslation = mysqlTable(
  "product_translation",
  {
    productId: ref().notNull(),
    locale: mysqlEnum(["it", "en"]).notNull(),
    name: varchar({ length: 255 }).notNull(),
    tagline: varchar({ length: 255 }),
    shortDescription: text(),
    description: text(),
    highlights: json().$type<string[]>(),
    faq: json().$type<{ question: string; answer: string }[]>(),
    seoTitle: varchar({ length: 255 }),
    seoDescription: varchar({ length: 512 }),
    /** Lo slug tradotto, quando differisce da product.slug. */
    slug: varchar({ length: 128 }),
  },
  (t) => [primaryKey({ columns: [t.productId, t.locale] })],
);

export const productMedia = mysqlTable(
  "product_media",
  {
    id: id(),
    productId: ref().notNull(),
    role: mysqlEnum(["cover", "gallery", "icon", "video"]).notNull(),
    path: varchar({ length: 512 }).notNull(),
    alt: json().$type<Record<string, string>>(),
    sort: int().notNull().default(0),
  },
  (t) => [index("product_media_product_idx").on(t.productId)],
);

/**
 * La variante è il pezzo che si compra. Il prezzo sta qui e non nel manifest
 * di un tabellone: così si cambia senza pubblicare una nuova versione.
 */
export const variant = mysqlTable(
  "variant",
  {
    id: id(),
    productId: ref().notNull(),
    sku: varchar({ length: 64 }).notNull(),
    name: varchar({ length: 255 }).notNull(),
    priceCents: int().notNull(),
    currency: varchar({ length: 3 }).notNull().default("EUR"),
    compareAtCents: int(),
    active: boolean().notNull().default(true),

    /* software */
    keygenPolicyId: varchar({ length: 36 }),
    keygenProductId: varchar({ length: 36 }),
    durationMonths: int(),
    entitlements: json().$type<string[]>(),

    /* tabellone */
    boardId: varchar({ length: 64 }),
    boardEntitlement: varchar({ length: 64 }),

    /* hardware */
    stock: int(),
    weightGrams: int(),
    hsCode: varchar({ length: 16 }),

    createdAt: timestamp().notNull().defaultNow(),
  },
  (t) => [uniqueIndex("variant_sku_idx").on(t.sku), index("variant_product_idx").on(t.productId)],
);

/** Un board pack caricato in admin: lo zip firmato e la sua release su Keygen. */
export const board = mysqlTable(
  "board",
  {
    /** L'id del manifest: non cambia mai, è nell'URL e nella scelta salvata. */
    id: varchar({ length: 64 }).primaryKey(),
    entitlement: varchar({ length: 64 }).notNull(),
    version: varchar({ length: 32 }).notNull(),
    manifest: json().notNull(),
    zipPath: varchar({ length: 512 }).notNull(),
    signatureOk: boolean().notNull().default(false),
    keygenReleaseId: varchar({ length: 36 }),
    publishedAt: timestamp(),
    productId: ref(),
    createdAt: timestamp().notNull().defaultNow(),
  },
  (t) => [uniqueIndex("board_entitlement_idx").on(t.entitlement)],
);

/* =====================================================================
   Vendite
   ===================================================================== */

export const order = mysqlTable(
  "order",
  {
    id: id(),
    number: varchar({ length: 32 }).notNull(),
    userId: ref(),
    email: varchar({ length: 255 }).notNull(),
    locale: mysqlEnum(["it", "en"]).notNull().default("it"),
    status: mysqlEnum([
      "pending",
      "paid",
      "fulfilled",
      "shipped",
      "cancelled",
      "refunded",
    ])
      .notNull()
      .default("pending"),
    currency: varchar({ length: 3 }).notNull().default("EUR"),
    subtotalCents: int().notNull(),
    vatCents: int().notNull(),
    shippingCents: int().notNull().default(0),
    totalCents: int().notNull(),
    /** Perché l'IVA è quella: serve a chi emette la fattura a mano. */
    vatMode: mysqlEnum(["it", "oss", "reverse_charge", "export"]).notNull(),
    vatNote: varchar({ length: 255 }),
    billing: json().notNull(),
    shipping: json(),
    stripeSessionId: varchar({ length: 255 }),
    stripePaymentIntentId: varchar({ length: 255 }),
    invoiceNumber: varchar({ length: 32 }),
    invoicedAt: datetime(),
    notes: text(),
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp().notNull().defaultNow().onUpdateNow(),
  },
  (t) => [
    uniqueIndex("order_number_idx").on(t.number),
    index("order_user_idx").on(t.userId),
    index("order_status_idx").on(t.status),
  ],
);

export const orderLine = mysqlTable(
  "order_line",
  {
    id: id(),
    orderId: ref().notNull(),
    variantId: ref(),
    kind: mysqlEnum(["software", "board", "hardware", "bundle"]).notNull(),
    description: varchar({ length: 255 }).notNull(),
    quantity: int().notNull().default(1),
    unitPriceCents: int().notNull(),
    vatRate: int().notNull(),
    /** Per un tabellone: la licenza a cui assegnare il diritto. */
    targetLicenseId: ref(),
    meta: json(),
  },
  (t) => [index("order_line_order_idx").on(t.orderId)],
);

export const shipment = mysqlTable(
  "shipment",
  {
    id: id(),
    orderId: ref().notNull(),
    carrier: varchar({ length: 64 }).notNull(),
    tracking: varchar({ length: 128 }),
    shippedAt: timestamp(),
    deliveredAt: timestamp(),
  },
  (t) => [index("shipment_order_idx").on(t.orderId)],
);

/* =====================================================================
   Licenze — specchio locale di Keygen
   ===================================================================== */

export const license = mysqlTable(
  "license",
  {
    id: id(),
    userId: ref(),
    /** La riga d'ordine che l'ha fatta nascere: impedisce che un lavoro
        ritentato rilasci una seconda licenza per lo stesso acquisto. */
    orderLineId: ref(),
    keygenLicenseId: varchar({ length: 36 }).notNull(),
    /** Solo le ultime cifre: la chiave intera resta su Keygen. */
    keyMasked: varchar({ length: 64 }),
    productName: varchar({ length: 128 }).notNull(),
    keygenPolicyId: varchar({ length: 36 }),
    status: mysqlEnum(["active", "expiring", "expired", "suspended"]).notNull().default("active"),
    expiresAt: datetime(),
    machinesUsed: int().notNull().default(0),
    machinesMax: int(),
    entitlements: json().$type<string[]>(),
    syncedAt: timestamp(),
    createdAt: timestamp().notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("license_keygen_idx").on(t.keygenLicenseId),
    uniqueIndex("license_order_line_idx").on(t.orderLineId),
    index("license_user_idx").on(t.userId),
  ],
);

export const licenseEvent = mysqlTable(
  "license_event",
  {
    id: id(),
    licenseId: ref().notNull(),
    type: mysqlEnum([
      "created",
      "renewed",
      "entitlement_granted",
      "entitlement_revoked",
      "machine_reset",
      "suspended",
      "note",
    ]).notNull(),
    orderId: ref(),
    /** Chi l'ha fatto: un utente dello staff, o "system" per gli automatismi. */
    actor: varchar({ length: 128 }).notNull(),
    payload: json(),
    createdAt: timestamp().notNull().defaultNow(),
  },
  (t) => [index("license_event_license_idx").on(t.licenseId)],
);

/* =====================================================================
   Affidabilità — un pagamento non si lavora due volte, e non si perde
   ===================================================================== */

export const webhookEvent = mysqlTable(
  "webhook_event",
  {
    id: id(),
    provider: mysqlEnum(["stripe", "keygen"]).notNull(),
    eventId: varchar({ length: 255 }).notNull(),
    type: varchar({ length: 128 }).notNull(),
    payload: json().notNull(),
    receivedAt: timestamp().notNull().defaultNow(),
    processedAt: timestamp(),
  },
  (t) => [uniqueIndex("webhook_event_idx").on(t.provider, t.eventId)],
);

export const job = mysqlTable(
  "job",
  {
    id: id(),
    type: varchar({ length: 64 }).notNull(),
    payload: json().notNull(),
    status: mysqlEnum(["queued", "running", "done", "failed"]).notNull().default("queued"),
    attempts: int().notNull().default(0),
    lastError: text(),
    runAfter: timestamp().notNull().defaultNow(),
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp().notNull().defaultNow().onUpdateNow(),
  },
  (t) => [index("job_status_idx").on(t.status, t.runAfter)],
);
