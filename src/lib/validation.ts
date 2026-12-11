import { z } from "zod";

export const ukPostcodeRegex = /^[A-Za-z]{1,2}\d[A-Za-z\d]?\s*\d[A-Za-z]{2}$/;
const phoneRegex = /^[+0-9()\-.\s]{7,20}$/;
export const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const emailField = z.string().trim().toLowerCase().email("Enter a valid email address");
const nameField = z.string().trim().min(2, "Please enter your full name");

/**
 * FormData.get() returns null for absent fields (e.g. unchecked checkboxes or
 * omitted inputs). Normalise null/undefined to "" so optional text fields
 * validate cleanly regardless of how the client submits the form.
 */
const formText = (max?: number) =>
  z.preprocess(
    (v) => (v === null || v === undefined ? "" : v),
    max === undefined ? z.string().trim() : z.string().trim().max(max),
  );

const phoneOptional = z.preprocess(
  (v) => (v === null || v === undefined ? "" : v),
  z.union([z.string().trim().regex(phoneRegex, "Enter a valid phone number"), z.literal("")]),
);
const phoneRequired = z.string().trim().regex(phoneRegex, "Enter a valid phone number");
/** Honeypot field — must stay empty. */
const honeypot = z.string().optional().default("");

const optionalNumber = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : v),
  z.coerce.number().optional(),
);

const optionalInt = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : v),
  z.coerce.number().int().optional(),
);

const boolCheckbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

// ---------------------------------------------------------------------------
// Public enquiry forms
// ---------------------------------------------------------------------------

export const contactSchema = z.object({
  name: nameField,
  email: emailField,
  phone: phoneOptional,
  category: z.enum(["general", "landlord", "tenant", "viewing"]),
  propertyReference: formText(60).default(""),
  message: z.string().trim().min(10, "Please include a short message (at least 10 characters)"),
  website: honeypot,
});

export const landlordEnquirySchema = z.object({
  name: nameField,
  email: emailField,
  phone: phoneRequired,
  postcode: z.string().trim().toUpperCase().regex(ukPostcodeRegex, "Enter a valid UK postcode"),
  numberOfProperties: z.coerce
    .number()
    .int("Enter a whole number")
    .min(1, "At least one property")
    .max(500, "Enter a realistic number"),
  desiredService: z.string().trim().min(2, "Please choose a service"),
  preferredContactMethod: z.enum(["email", "phone", "either"]),
  message: formText(2000).default(""),
  website: honeypot,
});

export const viewingEnquirySchema = z.object({
  name: nameField,
  email: emailField,
  phone: phoneRequired,
  preferredDate: formText(120).default(""),
  message: z.string().trim().min(5, "Please add a short message"),
  propertyId: z.string().uuid("Missing property"),
  propertyReference: z.string().trim().min(2, "Missing property reference"),
  website: honeypot,
});

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password"),
});

export const forgotPasswordSchema = z.object({ email: emailField });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(16, "Invalid reset token"),
    password: z.string().min(8, "Use at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

// ---------------------------------------------------------------------------
// Admin: properties
// ---------------------------------------------------------------------------

export const propertySchema = z.object({
  reference: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Add a reference")
    .max(30)
    .regex(/^[A-Z0-9-]+$/, "Use letters, numbers and dashes only"),
  title: z.string().trim().min(5, "Add a descriptive title"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, "Use lowercase letters, numbers and dashes"),
  description: z.string().trim().min(40, "Write a fuller description (at least 40 characters)"),
  listingStatus: z.enum(["rent", "sale"]).default("rent"),
  propertyType: z.string().trim().min(2, "Choose a property type"),
  bedrooms: z.coerce.number().int().min(0).max(20),
  bathrooms: z.coerce.number().int().min(0).max(10),
  receptions: z.coerce.number().int().min(0).max(10),
  price: z.coerce
  .number()
  .positive("Rent must be greater than zero")
  .max(100_000_000)
  .refine(
    (value) =>
      Math.abs(value * 100 - Math.round(value * 100)) < 0.00001,
    "Enter a maximum of two decimal places.",
  ),
  priceQualifier: formText(20).default("pcm"),
  addressLine1: z.string().trim().min(3, "Enter the street address"),
  addressLine2: formText(120).default(""),
  city: z.string().trim().min(2, "Enter a town or city"),
  postcode: z.string().trim().toUpperCase().regex(ukPostcodeRegex, "Enter a valid UK postcode"),
  latitude: optionalNumber,
  longitude: optionalNumber,
  availability: z.enum(["draft", "published", "let", "withdrawn"]),
  featured: boolCheckbox,
  floorAreaSqFt: optionalInt,
  councilTaxBand: formText(4).default(""),
  epcRating: z
    .preprocess(
      (v) => (v === null || v === undefined ? "" : v),
      z.union([z.string().trim().regex(/^[A-Ga-g]$/, "Use a single letter A–G"), z.literal("")]),
    )
    .default(""),
  tenure: formText(60).default(""),
  keyFeatures: z.array(z.string().trim().min(2)).max(30).default([]),
  feesInfo: formText(4000).default(""),
  tenancyInfo: formText(4000).default(""),
});

// ---------------------------------------------------------------------------
// Admin: articles
// ---------------------------------------------------------------------------

export const articleSchema = z.object({
  title: z.string().trim().min(5, "Add a headline"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, "Use lowercase letters, numbers and dashes"),
  excerpt: formText(300).default(""),
  body: z.string().trim().min(50, "Write at least a short article (50+ characters)"),
  category: z.string().trim().min(2, "Choose a category"),
  featuredImage: formText(500).default(""),
  status: z.enum(["draft", "published"]),
});

// ---------------------------------------------------------------------------
// Admin: packages
// ---------------------------------------------------------------------------

export const packageSchema = z.object({
  name: z.string().trim().min(3, "Add a package name"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, "Use lowercase letters, numbers and dashes"),
  tagline: formText(160).default(""),
  description: z.string().trim().min(20, "Describe what the package includes"),
  priceType: z.enum(["percentage", "fixed_monthly", "fixed_once", "poa"]),
  priceValue: optionalNumber,
  priceValueMax: optionalNumber,
  priceSuffix: formText(80).default(""),
  vatNote: formText(200).default("Plus VAT at the prevailing rate"),
  included: z.array(z.string().trim().min(2)).max(40).default([]),
  excluded: z.array(z.string().trim().min(2)).max(40).default([]),
  comparisonMatrix: z.record(z.string(), z.boolean()).default({}),
  isActive: boolCheckbox,
  sortOrder: z.coerce.number().int().min(0).max(100),
});

// ---------------------------------------------------------------------------
// Admin: settings & enquiries
// ---------------------------------------------------------------------------

export const settingsSchema = z.object({
  agencyName: z.string().trim().min(2, "Enter the agency name").max(80),
  tagline: formText(160).default(""),
  phone: z.string().trim().regex(phoneRegex, "Enter a valid phone number"),
  email: emailField,
  addressLine1: z.string().trim().min(3, "Enter the street address"),
  addressLine2: formText(120).default(""),
  city: z.string().trim().min(2, "Enter a town or city"),
  postcode: z.string().trim().toUpperCase().regex(ukPostcodeRegex, "Enter a valid UK postcode"),
  latitude: optionalNumber,
  longitude: optionalNumber,
  openingHours: z.array(z.string().trim().min(2)).max(20).default([]),
  serviceAreas: z.array(z.string().trim().min(2)).max(40).default([]),
  accreditations: z.array(z.string().trim().min(2)).max(20).default([]),
  accentColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour, e.g. #b08d57"),
  logoUrl: formText(500).default(""),
});

export const enquiryStatusSchema = z.object({
  status: z.enum(["new", "in_progress", "responded", "closed"]),
});

/** Flatten a Zod error into a { field: message } map for form display. */
export function zodIssues(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export type ActionState =
  | { ok: true; message?: string; redirect?: string }
  | { ok: false; error: string; issues?: Record<string, string> }
  | null;
