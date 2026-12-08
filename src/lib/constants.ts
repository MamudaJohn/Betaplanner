export const SITE_NAME = "Betaplanner";
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.betaplanner.co.uk";

export const NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "Landlords", href: "/landlords" },
  { label: "Properties", href: "/properties" },
  { label: "Contact Us", href: "/contact" },
] as const;

export const PROPERTY_TYPES = [
  "Flat",
  "Terraced House",
  "Semi-Detached House",
  "Detached House",
  "Maisonette",
  "Studio",
  "Penthouse",
  "Bungalow",
  "Cottage",
] as const;

export const ARTICLE_CATEGORIES = [
  "Market Updates",
  "Landlord Guidance",
  "Local Area",
  "Property News",
  "Tips & Advice",
] as const;

/** Feature rows used in the public landlord package comparison table. */
export const PACKAGE_FEATURES = [
  "Market appraisal & pricing advice",
  "Professional photography & floorplans",
  "Advertising on Rightmove, Zoopla & our website",
  "Accompanied viewings, 7 days a week",
  "Full referencing & Right to Rent checks",
  "Tenancy agreement & deposit registration",
  "Rent collection & monthly statements",
  "Arrears follow-up & rent chasing",
  "Quarterly inspections with photo reports",
  "24/7 maintenance coordination",
  "Compliance administration & renewals",
  "Check-out & deposit negotiation",
] as const;

export const AVAILABILITY_OPTIONS = [
  { value: "published", label: "Available now" },
  { value: "let", label: "Let agreed" },
] as const;

export const PROPERTY_STATUS_LABELS: Record<string, string> = {
  rent: "To let",
};

export const AVAILABILITY_LABELS: Record<string, string> = {
  draft: "Draft",
  published: "Published",
  let: "Let agreed",
  withdrawn: "Withdrawn",
};

export const ENQUIRY_TYPE_LABELS: Record<string, string> = {
  landlord: "Landlord",
  tenant: "Tenant",
  viewing: "Viewing",
  general: "General",
};

export const ENQUIRY_STATUS_LABELS: Record<string, string> = {
  new: "New",
  in_progress: "In progress",
  responded: "Responded",
  closed: "Closed",
};
