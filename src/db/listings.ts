import { env } from "cloudflare:workers";
import { relations } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import {  customType,  integer,  real,  sqliteTable,  text,} from "drizzle-orm/sqlite-core";

// Shared column definitions

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());

const date = (name: string) => integer(name, { mode: "timestamp_ms" });

const now = (name: string) =>date(name).notNull().$defaultFn(() => new Date());

const flag = (name: string) => integer(name, { mode: "boolean" }).notNull().default(false);

// Convert hundredths to pence when saving.
// Convert pence to hundredths when reading.

const hundredths = customType<{
data: number;
driverData: number;
}>({
  dataType: () => "integer",
  toDriver: (value) => Math.round(value * 100),
  fromDriver: (value) => value / 100,
});

// Properties

export const properties = sqliteTable("properties", {
  id: id(),

  reference: text("reference").notNull().unique(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),

  listingStatus: text("listing_status", {
    enum: ["rent", "sale"],
  }).notNull(),

  propertyType: text("property_type").notNull(),

  bedrooms: integer("bedrooms").notNull(),
  bathrooms: integer("bathrooms").notNull().default(1),
  receptions: integer("receptions").notNull().default(1),

  price: hundredths("price_pence").notNull(),

  priceQualifier: text("price_qualifier").notNull().default(""),

  addressLine1: text("address_line_1").notNull(),
  addressLine2: text("address_line_2"),

  city: text("city").notNull().default("London"),
  postcode: text("postcode").notNull(),

  latitude: real("latitude"),
  longitude: real("longitude"),

  availability: text("availability", {
    enum: ["draft", "published", "let", "withdrawn"],
  }).notNull().default("draft"),

  featured: flag("featured"),

  floorAreaSqFt: integer("floor_area_sqft"),
  councilTaxBand: text("council_tax_band"),
  epcRating: text("epc_rating"),
  tenure: text("tenure"),

  keyFeatures: text("key_features", { mode: "json" }).$type<string[]>().notNull().default([]),

  feesInfo: text("fees_info"),
  tenancyInfo: text("tenancy_info"),

  publishedAt: date("published_at"),
  createdAt: now("created_at"),
  updatedAt: now("updated_at"),
});

// Property images

export const propertyImages = sqliteTable("property_images", {
  id: id(),

  propertyId: text("property_id").notNull().references(() => properties.id, {
      onDelete: "cascade",
    }),

  url: text("url").notNull(),
  altText: text("alt_text").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  isMain: flag("is_main"),
  createdAt: now("created_at"),
});

// Enquiries

export const enquiries = sqliteTable("enquiries", {
  id: id(),

  type: text("type", {
    enum: ["landlord", "tenant", "viewing", "general"],
  }).notNull(),

  status: text("status", {
    enum: ["new", "in_progress", "responded", "closed"],
  }).notNull().default("new"),

  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  message: text("message").notNull().default(""),

  propertyId: text("property_id").references(
    () => properties.id,
    { onDelete: "set null" },
  ),

  propertyReference: text("property_reference"),
  postcode: text("postcode"),
  numberOfProperties: integer("number_of_properties"),
  desiredService: text("desired_service"),
  preferredContactMethod: text("preferred_contact_method"),

  source: text("source").notNull().default("website"),

  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  emailSent: flag("email_sent"),
  respondedAt: date("responded_at"),

  createdAt: now("created_at"),
  updatedAt: now("updated_at"),
});

// Relationships

const propertyLinks = relations(properties, ({ many }) => ({
  images: many(propertyImages),
}));

const imageLinks = relations(propertyImages, ({ one }) => ({
  property: one(properties, {
    fields: [propertyImages.propertyId],
    references: [properties.id],
  }),
}));

const enquiryLinks = relations(enquiries, ({ one }) => ({
  property: one(properties, {
    fields: [enquiries.propertyId],
    references: [properties.id],
  }),
}));

// Cloudflare D1 connection
// Article authors

const authors = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
});

// Articles

export const articles = sqliteTable("articles", {
  id: id(),

  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull().default(""),
  body: text("body").notNull().default(""),

  category: text("category")
    .notNull()
    .default("Property News"),

  featuredImage: text("featured_image"),

  status: text("status", {
    enum: ["draft", "published"],
  }).notNull().default("draft"),

  publishedAt: date("published_at"),

  authorId: text("author_id").references(
    () => authors.id,
    { onDelete: "set null" },
  ),

  createdAt: now("created_at"),
  updatedAt: now("updated_at"),
});

const articleLinks = relations(articles, ({ one }) => ({
  author: one(authors, {
    fields: [articles.authorId],
    references: [authors.id],
  }),
}));

// JSON string arrays

const strings = (name: string) =>
  text(name, { mode: "json" })
    .$type<string[]>()
    .notNull()
    .default([]);

// Landlord packages

export const packages = sqliteTable("packages", {
  id: id(),

  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  tagline: text("tagline").notNull().default(""),
  description: text("description").notNull().default(""),

  priceType: text("price_type", {
    enum: [
      "percentage",
      "fixed_monthly",
      "fixed_once",
      "poa",
    ],
  }).notNull().default("poa"),

  priceValue: hundredths("price_hundredths"),

  priceValueMax: hundredths("price_max_hundredths"),

  priceSuffix: text("price_suffix")
    .notNull()
    .default(""),

  vatNote: text("vat_note")
    .notNull()
    .default("Plus VAT at the prevailing rate"),

  included: strings("included"),
  excluded: strings("excluded"),

  comparisonMatrix: text("comparison_matrix", {
    mode: "json",
  })
    .$type<Record<string, boolean>>()
    .notNull()
    .default({}),

  isActive: integer("is_active", {
    mode: "boolean",
  }).notNull().default(true),

  sortOrder: integer("sort_order").notNull().default(0),

  createdAt: now("created_at"),
  updatedAt: now("updated_at"),
});

// Website settings

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),

  agencyName: text("agency_name")
    .notNull()
    .default("Betaplanner"),

  tagline: text("tagline").notNull().default(""),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),

  addressLine1: text("address_line_1").notNull().default(""),
  addressLine2: text("address_line_2").notNull().default(""),

  city: text("city").notNull().default("London"),
  postcode: text("postcode").notNull().default(""),

  latitude: real("latitude"),
  longitude: real("longitude"),

  openingHours: text("opening_hours", {
    mode: "json",
  })
    .$type<Record<string, string>>()
    .notNull()
    .default({}),

  serviceAreas: strings("service_areas"),
  accreditations: strings("accreditations"),

  accentColor: text("accent_color")
    .notNull()
    .default("#b08d57"),

  logoUrl: text("logo_url"),

  updatedAt: now("updated_at"),
});

export const db = drizzle(env.DB, {
  schema: {
    properties,
    propertyImages,
    enquiries,
    authors,
    articles,
    packages,
    settings,
    propertyLinks,
    imageLinks,
    enquiryLinks,
    articleLinks,
  },
});