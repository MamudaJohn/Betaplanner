import type {
  properties,
  propertyImages,
  enquiries,
  articles,
  packages,
  settings,
} from "./listings";

export type Property = typeof properties.$inferSelect;

export type PropertyImage = typeof propertyImages.$inferSelect;

export type Enquiry = typeof enquiries.$inferSelect;

export type Article = typeof articles.$inferSelect;

export type Package = typeof packages.$inferSelect;

export type AgencySettings = typeof settings.$inferSelect;