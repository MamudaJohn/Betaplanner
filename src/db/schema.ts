import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  numeric,
  jsonb,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const userRoleEnum = pgEnum("user_role", ["admin", "editor"]);

export const listingStatusEnum = pgEnum("listing_status", ["rent", "sale"]);

export const availabilityEnum = pgEnum("availability_status", [
  "draft",
  "published",
  "let",
  "withdrawn",
]);

export const enquiryTypeEnum = pgEnum("enquiry_type", [
  "landlord",
  "tenant",
  "viewing",
  "general",
]);

export const enquiryStatusEnum = pgEnum("enquiry_status", [
  "new",
  "in_progress",
  "responded",
  "closed",
]);

export const articleStatusEnum = pgEnum("article_status", ["draft", "published"]);

export const priceTypeEnum = pgEnum("price_type", [
  "percentage",
  "fixed_monthly",
  "fixed_once",
  "poa",
]);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

// ---------------------------------------------------------------------------
// Users, sessions, password resets
// ---------------------------------------------------------------------------

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: userRoleEnum("role").notNull().default("editor"),
  ...timestamps,
});

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("password_reset_tokens_user_idx").on(t.userId)],
);

// ---------------------------------------------------------------------------
// Properties & images
// ---------------------------------------------------------------------------

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    listingStatus: listingStatusEnum("listing_status").notNull(),
    propertyType: text("property_type").notNull(),
    bedrooms: integer("bedrooms").notNull(),
    bathrooms: integer("bathrooms").notNull().default(1),
    receptions: integer("receptions").notNull().default(1),
    price: numeric("price", { precision: 12, scale: 2, mode: "number" }).notNull(),
    // "pcm" | "pw" for rentals, empty string for sales
    priceQualifier: text("price_qualifier").notNull().default(""),
    addressLine1: text("address_line_1").notNull(),
    addressLine2: text("address_line_2"),
    city: text("city").notNull().default("London"),
    postcode: text("postcode").notNull(),
    latitude: numeric("latitude", { precision: 10, scale: 7, mode: "number" }),
    longitude: numeric("longitude", { precision: 10, scale: 7, mode: "number" }),
    availability: availabilityEnum("availability").notNull().default("draft"),
    featured: boolean("featured").notNull().default(false),
    floorAreaSqFt: integer("floor_area_sqft"),
    councilTaxBand: text("council_tax_band"),
    epcRating: text("epc_rating"),
    tenure: text("tenure"),
    keyFeatures: jsonb("key_features").$type<string[]>().notNull().default([]),
    feesInfo: text("fees_info"),
    tenancyInfo: text("tenancy_info"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("properties_availability_idx").on(t.availability),
    index("properties_listing_status_idx").on(t.listingStatus),
    index("properties_postcode_idx").on(t.postcode),
    index("properties_price_idx").on(t.price),
    index("properties_bedrooms_idx").on(t.bedrooms),
    index("properties_featured_idx").on(t.featured),
    index("properties_published_at_idx").on(t.publishedAt),
  ],
);

export const propertyImages = pgTable(
  "property_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    altText: text("alt_text").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    isMain: boolean("is_main").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("property_images_property_idx").on(t.propertyId)],
);

// ---------------------------------------------------------------------------
// Landlord service packages
// ---------------------------------------------------------------------------

export const packages = pgTable("packages", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  tagline: text("tagline").notNull().default(""),
  description: text("description").notNull().default(""),
  priceType: priceTypeEnum("price_type").notNull().default("poa"),
  priceValue: numeric("price_value", { precision: 10, scale: 2, mode: "number" }),
  // Optional upper bound so packages can advertise a range (e.g. 8–10%).
  priceValueMax: numeric("price_value_max", { precision: 10, scale: 2, mode: "number" }),
  priceSuffix: text("price_suffix").notNull().default(""),
  vatNote: text("vat_note").notNull().default("Plus VAT at the prevailing rate"),
  included: jsonb("included").$type<string[]>().notNull().default([]),
  excluded: jsonb("excluded").$type<string[]>().notNull().default([]),
  // Matrix used by the public comparison table: { "Feature label": true|false }
  comparisonMatrix: jsonb("comparison_matrix")
    .$type<Record<string, boolean>>()
    .notNull()
    .default({}),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// Enquiries
// ---------------------------------------------------------------------------

export const enquiries = pgTable(
  "enquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: enquiryTypeEnum("type").notNull(),
    status: enquiryStatusEnum("status").notNull().default("new"),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull().default(""),
    message: text("message").notNull().default(""),
    propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }),
    propertyReference: text("property_reference"),
    postcode: text("postcode"),
    numberOfProperties: integer("number_of_properties"),
    desiredService: text("desired_service"),
    preferredContactMethod: text("preferred_contact_method"),
    source: text("source").notNull().default("website"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    emailSent: boolean("email_sent").notNull().default(false),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("enquiries_status_idx").on(t.status),
    index("enquiries_type_idx").on(t.type),
    index("enquiries_created_idx").on(t.createdAt),
    index("enquiries_email_idx").on(t.email),
  ],
);

// ---------------------------------------------------------------------------
// News articles
// ---------------------------------------------------------------------------

export const articles = pgTable(
  "articles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    body: text("body").notNull().default(""),
    category: text("category").notNull().default("Property News"),
    featuredImage: text("featured_image"),
    status: articleStatusEnum("status").notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [
    index("articles_status_idx").on(t.status),
    index("articles_published_idx").on(t.publishedAt),
    index("articles_category_idx").on(t.category),
  ],
);

// ---------------------------------------------------------------------------
// Agency settings (singleton, id = 1)
// ---------------------------------------------------------------------------

export const settings = pgTable("settings", {
  id: integer("id").primaryKey(),
  agencyName: text("agency_name").notNull().default("Betaplanner"),
  tagline: text("tagline").notNull().default(""),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),
  addressLine1: text("address_line_1").notNull().default(""),
  addressLine2: text("address_line_2").notNull().default(""),
  city: text("city").notNull().default("London"),
  postcode: text("postcode").notNull().default(""),
  latitude: numeric("latitude", { precision: 10, scale: 7, mode: "number" }),
  longitude: numeric("longitude", { precision: 10, scale: 7, mode: "number" }),
  openingHours: jsonb("opening_hours")
    .$type<Record<string, string>>()
    .notNull()
    .default({}),
  serviceAreas: jsonb("service_areas").$type<string[]>().notNull().default([]),
  // Editable placeholders — the agency must confirm real accreditations.
  accreditations: jsonb("accreditations").$type<string[]>().notNull().default([]),
  accentColor: text("accent_color").notNull().default("#b08d57"),
  logoUrl: text("logo_url"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Audit logs
// ---------------------------------------------------------------------------

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    userEmail: text("user_email"),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("audit_logs_created_idx").on(t.createdAt),
    index("audit_logs_entity_idx").on(t.entity),
    index("audit_logs_user_idx").on(t.userId),
  ],
);

// ---------------------------------------------------------------------------
// Relations
// ---------------------------------------------------------------------------

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  articles: many(articles),
  auditLogs: many(auditLogs),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const passwordResetTokensRelations = relations(passwordResetTokens, ({ one }) => ({
  user: one(users, { fields: [passwordResetTokens.userId], references: [users.id] }),
}));

export const propertiesRelations = relations(properties, ({ many }) => ({
  images: many(propertyImages),
  enquiries: many(enquiries),
}));

export const propertyImagesRelations = relations(propertyImages, ({ one }) => ({
  property: one(properties, {
    fields: [propertyImages.propertyId],
    references: [properties.id],
  }),
}));

export const enquiriesRelations = relations(enquiries, ({ one }) => ({
  property: one(properties, {
    fields: [enquiries.propertyId],
    references: [properties.id],
  }),
}));

export const articlesRelations = relations(articles, ({ one }) => ({
  author: one(users, { fields: [articles.authorId], references: [users.id] }),
}));

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type User = typeof users.$inferSelect;
export type Property = typeof properties.$inferSelect;
export type PropertyImage = typeof propertyImages.$inferSelect;
export type Package = typeof packages.$inferSelect;
export type Enquiry = typeof enquiries.$inferSelect;
export type Article = typeof articles.$inferSelect;
export type AgencySettings = typeof settings.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;

export const formRateLimits = pgTable(
  "form_rate_limits",
  {
    key: text("key").primaryKey(),
    hits: integer("hits").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("form_rate_limits_expiry_idx").on(table.expiresAt)],
);