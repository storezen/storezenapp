import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  json,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

/** CMS page layout structure — array of block instances */
export type CmsLayout = CmsBlock[];

export interface CmsBlock {
  id: string;
  blockType: string;
  definitionId?: string;
  settings: Record<string, unknown>;
  enabled: boolean;
  showOnDesktop: boolean;
  showOnMobile: boolean;
  styles?: Record<string, string>;
  sortOrder?: number;
}

export const usersTable = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  password: varchar("password", { length: 255 }).notNull(),
  plan: varchar("plan", { length: 50 }).default("free"),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
  emailVerified: boolean("email_verified"),
  emailVerificationToken: varchar("email_verification_token", { length: 255 }),
  emailVerificationExpiresAt: timestamp("email_verification_expires_at", { withTimezone: true }),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const storesTable = pgTable("stores", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).unique().notNull(),
  logo: varchar("logo", { length: 1024 }),
  theme: varchar("theme", { length: 100 }).default("minimal"),
  themeColors: jsonb("theme_colors").default(sql`'{}'::jsonb`),
  tiktokPixel: varchar("tiktok_pixel", { length: 255 }),
  metaPixel: varchar("meta_pixel", { length: 255 }),
  whatsappNumber: varchar("whatsapp_number", { length: 50 }),
  whatsappProvider: varchar("whatsapp_provider", { length: 100 }).default("ultramsg"),
  whatsappApiKey: varchar("whatsapp_api_key", { length: 1024 }),
  whatsappInstance: varchar("whatsapp_instance", { length: 255 }),
  deliverySettings: jsonb("delivery_settings").default(sql`'{}'::jsonb`),
  paymentMethods: jsonb("payment_methods").default(sql`'{}'::jsonb`),
  notificationSettings: jsonb("notification_settings").default(sql`'{"orderNotifications":true,"whatsappUpdates":true,"lowStockAlerts":true}'::jsonb`),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const storeCollectionsTable = pgTable(
  "store_collections",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    storeId: uuid("store_id")
      .notNull()
      .references(() => storesTable.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull(),
    description: text("description"),
    image: varchar("image", { length: 1024 }),
    sortOrder: integer("sort_order").default(0),
    /** Max products shown for this collection on the storefront; null = no cap. */
    maxProducts: integer("max_products"),
    isActive: boolean("is_active").default(true),
    /** `manual` = explicit product list; `smart` = rules-based membership. */
    collectionKind: varchar("collection_kind", { length: 20 }).default("manual").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [uniqueIndex("store_collections_store_slug_uniq").on(t.storeId, t.slug)],
);

export const storeCollectionRulesTable = pgTable("store_collection_rules", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  collectionId: uuid("collection_id")
    .notNull()
    .references(() => storeCollectionsTable.id, { onDelete: "cascade" }),
  field: varchar("field", { length: 50 }).notNull(),
  operator: varchar("operator", { length: 20 }).notNull(),
  value: text("value").notNull(),
});

export const productsTable = pgTable("products", {
  id: uuid("id").primaryKey(),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull(),
  description: text("description"),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  salePrice: numeric("sale_price", { precision: 12, scale: 2 }),
  costPrice: numeric("cost_price", { precision: 12, scale: 2 }),
  stock: integer("stock").default(0),
  lowStockThreshold: integer("low_stock_threshold").default(5),
  images: jsonb("images").default(sql`'[]'::jsonb`),
  variants: jsonb("variants").default(sql`'{}'::jsonb`),
  urduDescription: text("urdu_description"),
  tiktokCaption: text("tiktok_caption"),
  whatsappText: text("whatsapp_text"),
  metaTitle: varchar("meta_title", { length: 255 }),
  metaDesc: text("meta_desc"),
  category: varchar("category", { length: 255 }),
  tags: jsonb("tags").default(sql`'[]'::jsonb`),
  isActive: boolean("is_active").default(true),
  isFeatured: boolean("is_featured").default(false),
  isDraft: boolean("is_draft").default(false),
  vendor: varchar("vendor", { length: 255 }),
  productType: varchar("product_type", { length: 255 }),
  sku: varchar("sku", { length: 120 }),
  barcode: varchar("barcode", { length: 120 }),
  trackInventory: boolean("track_inventory").default(true),
  sortOrder: integer("sort_order").default(0),
  publishAt: timestamp("publish_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const storeCollectionProductsTable = pgTable(
  "store_collection_products",
  {
    collectionId: uuid("collection_id")
      .notNull()
      .references(() => storeCollectionsTable.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => productsTable.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").default(0),
  },
  (t) => [primaryKey({ columns: [t.collectionId, t.productId] })],
);

export const ordersTable = pgTable("orders", {
  id: uuid("id").primaryKey(),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id),
  customerName: varchar("customer_name", { length: 255 }).notNull(),
  customerPhone: varchar("customer_phone", { length: 50 }).notNull(),
  customerCity: varchar("customer_city", { length: 255 }).notNull(),
  customerEmail: varchar("customer_email", { length: 255 }),
  customerAddress: text("customer_address").notNull(),
  items: jsonb("items").notNull(),
  subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull(),
  deliveryFee: numeric("delivery_fee", { precision: 12, scale: 2 }).default("0"),
  discount: numeric("discount", { precision: 12, scale: 2 }).default("0"),
  total: numeric("total", { precision: 12, scale: 2 }).notNull(),
  paymentMethod: varchar("payment_method", { length: 50 }).default("cod"),
  paymentStatus: varchar("payment_status", { length: 50 }).default("pending"),
  orderStatus: varchar("order_status", { length: 50 }).default("new"),
  couponCode: varchar("coupon_code", { length: 100 }),
  refCode: varchar("ref_code", { length: 100 }),
  trackingNumber: varchar("tracking_number", { length: 255 }),
  courier: varchar("courier", { length: 255 }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const shipmentsTable = pgTable("shipments", {
  id: uuid("id").primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => ordersTable.id),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id),
  courier: varchar("courier", { length: 255 }).notNull(),
  trackingNumber: varchar("tracking_number", { length: 255 }),
  bookingId: varchar("booking_id", { length: 255 }),
  status: varchar("status", { length: 100 }).default("booked"),
  rawStatus: jsonb("raw_status"),
  bookedAt: timestamp("booked_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const whatsappLogsTable = pgTable("whatsapp_logs", {
  id: uuid("id").primaryKey(),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id),
  orderId: uuid("order_id"),
  phone: varchar("phone", { length: 50 }).notNull(),
  message: text("message").notNull(),
  status: varchar("status", { length: 50 }).default("sent"),
  sentAt: timestamp("sent_at", { withTimezone: true }).defaultNow(),
});

/** In-app notifications for store dashboards (bell icon). */
export const notificationsTable = pgTable("notifications", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 50 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  body: text("body"),
  data: jsonb("data").$type<Record<string, unknown>>(),
  read: boolean("read").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Per-store notification channel preferences. */
export const notificationPreferencesTable = pgTable("notification_preferences", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id, { onDelete: "cascade" }),
  channel: varchar("channel", { length: 20 }).notNull(), // email | whatsapp | in_app
  eventType: varchar("event_type", { length: 50 }).notNull(), // order_created | password_reset | ...
  enabled: boolean("enabled").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

/** Queue for async notification delivery with retry. */
export const notificationQueueTable = pgTable("notification_queue", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  storeId: uuid("store_id")
    .references(() => storesTable.id, { onDelete: "set null" }),
  channel: varchar("channel", { length: 20 }).notNull(), // email | whatsapp | in_app
  type: varchar("type", { length: 50 }).notNull(),
  recipient: varchar("recipient", { length: 255 }), // email address or phone
  payload: jsonb("payload").$type<Record<string, unknown>>(),
  status: varchar("status", { length: 20 }).default("pending"), // pending | processing | sent | failed
  retryCount: integer("retry_count").default(0),
  maxRetries: integer("max_retries").default(3),
  lastError: text("last_error"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }).defaultNow(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const conversationStateTable = pgTable("conversation_state", {
  id: uuid("id").primaryKey(),
  phone: varchar("phone", { length: 50 }).notNull(),
  orderId: uuid("order_id"),
  waitingFor: varchar("waiting_for", { length: 100 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const influencersTable = pgTable("influencers", {
  id: uuid("id").primaryKey(),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id),
  name: varchar("name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 50 }),
  email: varchar("email", { length: 255 }),
  refCode: varchar("ref_code", { length: 100 }).unique().notNull(),
  commissionPercent: numeric("commission_percent", { precision: 5, scale: 2 }).default("10"),
  totalClicks: integer("total_clicks").default(0),
  totalOrders: integer("total_orders").default(0),
  totalCommission: numeric("total_commission", { precision: 12, scale: 2 }).default("0"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

/** Individual referral events (who clicked, who ordered, reward status). */
export const referralsTable = pgTable("referrals", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id),
  influencerId: uuid("influencer_id")
    .notNull()
    .references(() => influencersTable.id),
  orderId: uuid("order_id")
    .references(() => ordersTable.id),
  refCode: varchar("ref_code", { length: 100 }).notNull(),
  visitorPhone: varchar("visitor_phone", { length: 50 }),
  status: varchar("status", { length: 20 }).default("clicked"), // clicked | ordered | converted | rewarded
  rewardType: varchar("reward_type", { length: 50 }),
  rewardValue: numeric("reward_value", { precision: 12, scale: 2 }),
  clickedAt: timestamp("clicked_at", { withTimezone: true }).defaultNow(),
  convertedAt: timestamp("converted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

/** Referral rewards issued to influencers or referred customers. */
export const referralRewardsTable = pgTable("referral_rewards", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id),
  influencerId: uuid("influencer_id")
    .references(() => influencersTable.id),
  referralId: uuid("referral_id")
    .references(() => referralsTable.id),
  orderId: uuid("order_id")
    .references(() => ordersTable.id),
  type: varchar("type", { length: 30 }).notNull(), // commission | discount | free_delivery
  value: numeric("value", { precision: 12, scale: 2 }).notNull(),
  status: varchar("status", { length: 20 }).default("pending"), // pending | issued | redeemed | expired
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  issuedAt: timestamp("issued_at", { withTimezone: true }).defaultNow(),
  redeemedAt: timestamp("redeemed_at", { withTimezone: true }),
});

export const couponsTable = pgTable("coupons", {
  id: uuid("id").primaryKey(),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id),
  code: varchar("code", { length: 100 }).notNull(),
  type: varchar("type", { length: 50 }).notNull(), // percent | fixed | free_delivery | buy_x_get_y
  value: numeric("value", { precision: 12, scale: 2 }).notNull(),
  minOrder: numeric("min_order", { precision: 12, scale: 2 }).default("0"),
  usageLimit: integer("usage_limit"),
  usedCount: integer("used_count").default(0),
  isActive: boolean("is_active").default(true),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  /** Rules for buy_x_get_y: { buyProductIds: string[], buyQty: number, getProductId: string, getQty: number } */
  rules: jsonb("rules").$type<Record<string, unknown>>(),
  /** Optional customer group restriction: all | returning | new */
  customerGroup: varchar("customer_group", { length: 30 }).default("all"),
});

export const reviewsTable = pgTable("reviews", {
  id: uuid("id").primaryKey(),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id),
  productId: uuid("product_id")
    .notNull()
    .references(() => productsTable.id),
  customerName: varchar("customer_name", { length: 255 }).notNull(),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  images: jsonb("images").default(sql`'[]'::jsonb`),
  isApproved: boolean("is_approved").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// Inventory history log
export const inventoryHistoryTable = pgTable("inventory_history", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: uuid("product_id")
    .notNull()
    .references(() => productsTable.id, { onDelete: "cascade" }),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id, { onDelete: "cascade" }),
  // manual, order, restock, import
  reason: varchar("reason", { length: 50 }).notNull(),
  // positive = added, negative = removed
  quantityChange: integer("quantity_change").notNull(),
  stockBefore: integer("stock_before").notNull(),
  stockAfter: integer("stock_after").notNull(),
  referenceId: uuid("reference_id"), // order_id, user_id, etc.
  note: text("note"),
  createdBy: uuid("created_by").references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// Product bundles (kits/discounts)
export const bundlesTable = pgTable("bundles", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull(),
  description: text("description"),
  discountType: varchar("discount_type", { length: 30 }).default("percentage"),
  discountValue: numeric("discount_value", { precision: 12, scale: 2 }).notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const bundleItemsTable = pgTable("bundle_items", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  bundleId: uuid("bundle_id")
    .notNull()
    .references(() => bundlesTable.id, { onDelete: "cascade" }),
  productId: uuid("product_id")
    .notNull()
    .references(() => productsTable.id, { onDelete: "cascade" }),
  quantity: integer("quantity").default(1),
});

// Stock reservations (cart hold)
export const stockReservationsTable = pgTable("stock_reservations", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: uuid("product_id")
    .notNull()
    .references(() => productsTable.id, { onDelete: "cascade" }),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id, { onDelete: "cascade" }),
  sessionId: varchar("session_id", { length: 255 }).notNull(),
  quantity: integer("quantity").notNull(),
  reservedAt: timestamp("reserved_at", { withTimezone: true }).defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  status: varchar("status", { length: 20 }).default("pending"),
});

export const orderStatusHistoryTable = pgTable("order_status_history", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: uuid("order_id")
    .notNull()
    .references(() => ordersTable.id),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id),
  previousStatus: varchar("previous_status", { length: 50 }).notNull(),
  nextStatus: varchar("next_status", { length: 50 }).notNull(),
  changedBy: varchar("changed_by", { length: 100 }),
  actorType: varchar("actor_type", { length: 20 }).default("system"),
  changedAt: timestamp("changed_at", { withTimezone: true }).defaultNow(),
});

// ── Order Events Log (event sourcing) ─────────────────────────────────────────
export const orderEventsTable = pgTable("order_events", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: uuid("order_id")
    .notNull()
    .references(() => ordersTable.id),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id),
  // order_created, order_confirmed, order_shipped, order_delivered, etc.
  eventType: varchar("event_type", { length: 50 }).notNull(),
  previousStatus: varchar("previous_status", { length: 50 }),
  newStatus: varchar("new_status", { length: 50 }),
  // JSON metadata (tracking info, courier data, etc.)
  metadata: jsonb("metadata").default(sql`'{}'::jsonb`),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const abandonedCartsTable = pgTable("abandoned_carts", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id),
  customerPhone: varchar("customer_phone", { length: 50 }),
  customerName: varchar("customer_name", { length: 255 }),
  customerEmail: varchar("customer_email", { length: 255 }),
  items: jsonb("items").notNull().default(sql`'[]'::jsonb`),
  recovered: boolean("recovered").default(false),
  source: varchar("source", { length: 30 }).default("web"),
  reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
  reminderCount: integer("reminder_count").default(0),
  lastChannel: varchar("last_channel", { length: 20 }), // whatsapp | email
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const storePagesTable = pgTable("store_pages", {
  id: uuid("id").primaryKey(),
  storeId: uuid("store_id")
    .notNull()
    .unique()
    .references(() => storesTable.id),
  homeBlocks: jsonb("home_blocks").default(sql`'[]'::jsonb`),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const refreshTokensTable = pgTable("refresh_tokens", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id),
  tokenHash: varchar("token_hash", { length: 255 }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  revoked: boolean("revoked").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const passwordResetTokensTable = pgTable("password_reset_tokens", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id),
  tokenHash: varchar("token_hash", { length: 255 }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  used: boolean("used").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const platformSettingsTable = pgTable("platform_settings", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  maintenanceMode: boolean("maintenance_mode").default(false),
  settings: jsonb("settings").default(sql`'{}'::jsonb`),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

/** Raw analytics event (append-only, TTL-cleaned) – GDPR-safe (no IP stored). */
export const analyticsEventsTable = pgTable(
  "analytics_events",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    storeId: uuid("store_id")
      .notNull()
      .references(() => storesTable.id, { onDelete: "cascade" }),
    eventType: varchar("event_type", { length: 50 }).notNull(),
    sessionId: varchar("session_id", { length: 100 }),
    productId: uuid("product_id"),
    orderId: uuid("order_id"),
    url: varchar("url", { length: 1000 }),
    referrer: varchar("referrer", { length: 500 }),
    userAgent: varchar("user_agent", { length: 500 }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("analytics_events_store_day_idx").on(t.storeId, t.createdAt),
    index("analytics_events_type_idx").on(t.storeId, t.eventType),
  ],
);

/** One row per store per calendar day; feeds dashboard analytics. */
export const storeAnalyticsDailyTable = pgTable(
  "store_analytics_daily",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    storeId: uuid("store_id")
      .notNull()
      .references(() => storesTable.id, { onDelete: "cascade" }),
    day: varchar("day", { length: 10 }).notNull(),
    sessions: integer("sessions").default(0),
    productViews: integer("product_views").default(0),
    addToCarts: integer("add_to_carts").default(0),
    checkouts: integer("checkouts").default(0),
    ordersPlaced: integer("orders_placed").default(0),
    revenue: numeric("revenue", { precision: 14, scale: 2 }).default("0"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [uniqueIndex("store_analytics_daily_store_id_day").on(t.storeId, t.day)],
);

export const marketingCampaignsTable = pgTable("marketing_campaigns", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  channel: varchar("channel", { length: 32 }).notNull().default("meta"),
  status: varchar("status", { length: 20 }).notNull().default("draft"),
  budget: numeric("budget", { precision: 12, scale: 2 }).default("0"),
  spend: numeric("spend", { precision: 12, scale: 2 }).default("0"),
  impressions: integer("impressions").default(0),
  clicks: integer("clicks").default(0),
  conversions: integer("conversions").default(0),
  notes: text("notes"),
  startAt: timestamp("start_at", { withTimezone: true }),
  endAt: timestamp("end_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// ── CMS: reusable block definitions ────────────────────────────────────────────
export const cmsBlockDefinitionsTable = pgTable(
  "cms_block_definitions",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    storeId: uuid("store_id").references(() => storesTable.id, { onDelete: "cascade" }),
    /** null = platform-level (available to all stores) */
    name: varchar("name", { length: 100 }).notNull(),
    type: varchar("type", { length: 50 }).notNull(),
    /** JSON Schema for this block type's settings */
    schema: json("schema").$type<Record<string, unknown>>(),
    /** Default settings JSON */
    defaults: json("defaults").$type<Record<string, unknown>>(),
    /** Custom CSS tokens (color, spacing, typography overrides) */
    styles: json("styles").$type<Record<string, string>>(),
    /** 'core' | 'custom' | 'app' */
    source: varchar("source", { length: 20 }).default("core").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index("cms_block_def_store_idx").on(t.storeId),
    uniqueIndex("cms_block_def_name_store_uniq").on(t.name, t.storeId),
  ],
);

// ── CMS: pages (homepage, landing, campaign, blog, policy, etc.) ──────────────
export const cmsPagesTable = pgTable(
  "cms_pages",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    storeId: uuid("store_id")
      .notNull()
      .references(() => storesTable.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    /** URL slug — e.g. 'homepage', 'summer-sale', 'size-guide' */
    slug: varchar("slug", { length: 100 }).notNull(),
    /** 'homepage' | 'landing' | 'campaign' | 'blog' | 'policy' | 'influencer' | 'custom' */
    kind: varchar("kind", { length: 30 }).notNull().default("custom"),
    /** Current published JSON layout */
    layout: json("layout"),
    /** Scheduled publish time */
    publishAt: timestamp("publish_at", { withTimezone: true }),
    isPublished: boolean("is_published").default(false),
    seoTitle: varchar("seo_title", { length: 255 }),
    seoDescription: text("seo_description"),
    seoImage: varchar("seo_image", { length: 1024 }),
    /** Custom <head> additions */
    customHead: text("custom_head"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index("cms_pages_store_idx").on(t.storeId),
    uniqueIndex("cms_pages_slug_store_uniq").on(t.storeId, t.slug),
  ],
);

// ── CMS: section instances (block instances on a page) ────────────────────────
export const cmsPageBlocksTable = pgTable(
  "cms_page_blocks",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    pageId: uuid("page_id")
      .notNull()
      .references(() => cmsPagesTable.id, { onDelete: "cascade" }),
    /** References cms_block_definitions.id for reusable blocks; null for inline blocks */
    definitionId: uuid("definition_id").references(() => cmsBlockDefinitionsTable.id, { onDelete: "set null" }),
    blockType: varchar("block_type", { length: 50 }).notNull(),
    /** JSON settings for this block instance */
    settings: json("settings").$type<Record<string, unknown>>(),
    sortOrder: integer("sort_order").default(0),
    enabled: boolean("enabled").default(true),
    showOnDesktop: boolean("show_on_desktop").default(true),
    showOnMobile: boolean("show_on_mobile").default(true),
    /** Background color, spacing tokens, custom styles */
    styles: json("styles").$type<Record<string, string>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [index("cms_page_blocks_page_idx").on(t.pageId)],
);

// ── CMS: revision history for pages ────────────────────────────────────────────
export const cmsRevisionsTable = pgTable(
  "cms_revisions",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    pageId: uuid("page_id")
      .notNull()
      .references(() => cmsPagesTable.id, { onDelete: "cascade" }),
    /** Snapshot of the full layout JSON at this revision */
    layoutSnapshot: json("layout_snapshot").$type<CmsLayout>(),
    /** Auto-save = 'autosave', manual save = 'draft', publish = 'published' */
    type: varchar("type", { length: 20 }).default("autosave"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [index("cms_revisions_page_idx").on(t.pageId)],
);

// ── CMS: reusable content blocks (snippets, partials) ─────────────────────────
export const cmsSnippetsTable = pgTable(
  "cms_snippets",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    storeId: uuid("store_id")
      .notNull()
      .references(() => storesTable.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 100 }).notNull(),
    description: text("description"),
    /** JSON content for the snippet */
    content: json("content").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index("cms_snippets_store_idx").on(t.storeId),
    uniqueIndex("cms_snippets_name_store_uniq").on(t.storeId, t.name),
  ],
);

// ── CMS: section templates (saved layouts for reuse) ──────────────────────────
export const cmsTemplatesTable = pgTable(
  "cms_templates",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    storeId: uuid("store_id")
      .notNull()
      .references(() => storesTable.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 100 }).notNull(),
    description: text("description"),
    /** Layout JSON for this template */
    layout: json("layout"),
    /** 'store' | 'platform' */
    scope: varchar("scope", { length: 20 }).default("store"),
    usageCount: integer("usage_count").default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index("cms_templates_store_idx").on(t.storeId),
    uniqueIndex("cms_templates_name_store_uniq").on(t.storeId, t.name),
  ],
);

// ── CMS: content translations ─────────────────────────────────────────────────
export const cmsTranslationsTable = pgTable(
  "cms_translations",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    storeId: uuid("store_id")
      .notNull()
      .references(() => storesTable.id, { onDelete: "cascade" }),
    /** 'page' | 'snippet' | 'block' | 'template' */
    resourceType: varchar("resource_type", { length: 30 }).notNull(),
    resourceId: uuid("resource_id").notNull(),
    locale: varchar("locale", { length: 10 }).notNull(),
    /** Translated JSON content */
    content: json("content").default("{}"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index("cms_translations_store_idx").on(t.storeId),
    index("cms_translations_resource_idx").on(t.resourceType, t.resourceId),
    uniqueIndex("cms_translations_uniq").on(t.storeId, t.resourceType, t.resourceId, t.locale),
  ],
);

// ── CMS: media assets (image, video, file references) ───────────────────────────
export const cmsMediaTable = pgTable(
  "cms_media",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    storeId: uuid("store_id")
      .notNull()
      .references(() => storesTable.id, { onDelete: "cascade" }),
    url: varchar("url", { length: 1024 }).notNull(),
    filename: varchar("filename", { length: 255 }),
    mimeType: varchar("mime_type", { length: 100 }),
    size: integer("size"),
    width: integer("width"),
    height: integer("height"),
    alt: varchar("alt", { length: 255 }),
    /** 'image' | 'video' | 'file' */
    kind: varchar("kind", { length: 20 }).default("image"),
    /** JSON metadata from CDN/AI processing */
    metadata: json("metadata").default("{}"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [index("cms_media_store_idx").on(t.storeId)],
);



// ── Feature Flags ──────────────────────────────────────────────────────────────
export const featureFlagsTable = pgTable("feature_flags", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  key: varchar("key", { length: 100 }).unique().notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  enabled: boolean("enabled").default(false).notNull(),
  category: varchar("category", { length: 20 }).default("general").notNull(),
  rolloutPercent: integer("rollout_percent").default(0).notNull(),
  metadata: jsonb("metadata").default(sql`'{}'::jsonb`),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// ── Media ─────────────────────────────────────────────────────────────────────
export const mediaTable = pgTable("media", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  url: varchar("url", { length: 1024 }).notNull(),
  publicId: varchar("public_id", { length: 500 }),
  filename: varchar("filename", { length: 255 }).notNull(),
  originalName: varchar("original_name", { length: 255 }).notNull(),
  mimeType: varchar("mime_type", { length: 100 }).notNull(),
  size: integer("size").notNull().default(0),
  width: integer("width"),
  height: integer("height"),
  folder: varchar("folder", { length: 255 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ── Webhook Events (for idempotency) ─────────────────────────────────────────
export const webhookEventsTable = pgTable("webhook_events", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  provider: varchar("provider", { length: 20 }).notNull(),
  eventId: varchar("event_id", { length: 255 }).notNull(),
  eventType: varchar("event_type", { length: 100 }).notNull(),
  payload: jsonb("payload").default(sql`'{}'::jsonb`),
  status: varchar("status", { length: 20 }).default("processed"),
  processedAt: timestamp("processed_at", { withTimezone: true }).defaultNow(),
  retryCount: integer("retry_count").default(0),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
},
(t) => [uniqueIndex("webhook_event_uniq").on(t.provider, t.eventId)]);

// Store Users - RBAC (Multi-tenant user access)
export const storeUsersTable = pgTable("store_users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  storeId: uuid("store_id")
    .notNull()
    .references(() => storesTable.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 20 }).notNull().default("viewer"), // owner, admin, manager, viewer
  status: varchar("status", { length: 20 }).notNull().default("active"), // active, invited, suspended
  permissions: jsonb("permissions").default(sql`'[]'::jsonb`),
  invitationToken: varchar("invitation_token", { length: 255 }),
  invitedAt: timestamp("invited_at", { withTimezone: true }),
  joinedAt: timestamp("joined_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ============================================
// BILLING & SUBSCRIPTIONS
// ============================================

export const plansTable = pgTable("plans", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  stripePriceId: varchar("stripe_price_id", { length: 255 }),
  name: varchar("name", { length: 50 }).notNull(),
  slug: varchar("slug", { length: 50 }).unique().notNull(),
  description: varchar("description", { length: 500 }),
  price: integer("price").notNull().default(0), // cents (0 = free)
  interval: varchar("interval", { length: 20 }).default("month"), // month | year
  featured: boolean("featured").default(false),
  sortOrder: integer("sort_order").default(0),
  features: jsonb("features").default(sql`'[]'::jsonb`), // list of feature strings for UI
  limits: jsonb("limits").default(sql`'{}'::jsonb`), // { products: 50, orders: 100, stores: 1, team: 0, storage_mb: 50 }
  trialDays: integer("trial_days").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const subscriptionsTable = pgTable("subscriptions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  planId: uuid("plan_id")
    .notNull()
    .references(() => plansTable.id),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 255 }),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
  status: varchar("status", { length: 30 }).notNull().default("active"), // active | trialing | past_due | canceled | incomplete | incomplete_expired
  currentPeriodStart: timestamp("current_period_start", { withTimezone: true }),
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  trialStart: timestamp("trial_start", { withTimezone: true }),
  trialEnd: timestamp("trial_end", { withTimezone: true }),
  canceledAt: timestamp("canceled_at", { withTimezone: true }),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const usageRecordsTable = pgTable("usage_records", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  metric: varchar("metric", { length: 50 }).notNull(),
  value: integer("value").notNull().default(0),
  periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
  periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
},
(t) => [uniqueIndex("usage_user_metric_period_idx").on(t.userId, t.metric, t.periodStart, t.periodEnd)]);

export const invoicesTable = pgTable("invoices", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  subscriptionId: uuid("subscription_id").references(() => subscriptionsTable.id),
  stripeInvoiceId: varchar("stripe_invoice_id", { length: 255 }),
  amount: integer("amount").notNull(), // cents
  currency: varchar("currency", { length: 10 }).default("usd"),
  status: varchar("status", { length: 30 }).default("pending"), // pending | paid | void | uncollectible
  paidAt: timestamp("paid_at", { withTimezone: true }),
  periodStart: timestamp("period_start", { withTimezone: true }),
  periodEnd: timestamp("period_end", { withTimezone: true }),
  invoiceUrl: varchar("invoice_url", { length: 1024 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// Role permissions mapping
export const ROLE_PERMISSIONS = {
  owner: ["store:read", "store:update", "store:delete", "users:read", "users:invite", "users:manage", "users:remove", "products:read", "products:create", "products:update", "products:delete", "orders:read", "orders:update", "orders:delete", "collections:read", "collections:create", "collections:update", "collections:delete", "billing:read", "billing:manage", "settings:read", "settings:update", "ai:use"],
  admin: ["store:read", "store:update", "users:read", "users:invite", "users:manage", "products:read", "products:create", "products:update", "products:delete", "orders:read", "orders:update", "collections:read", "collections:create", "collections:update", "collections:delete", "billing:read", "settings:read", "settings:update", "ai:use"],
  manager: ["products:read", "products:create", "products:update", "products:delete", "orders:read", "orders:update", "collections:read", "collections:create", "collections:update", "ai:use"],
  viewer: ["products:read", "orders:read", "collections:read"],
} as const;
