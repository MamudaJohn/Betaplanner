"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { properties, propertyImages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

const fields = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(5000),
  addressLine1: z.string().trim().min(1).max(200),
  city: z.string().trim().min(1).max(100),
  postcode: z.string().trim().min(1).max(16),
  // price: z.string().trim().regex(/^\d{1,9}(\.\d{1,2})?$/, "Enter a price such as 275000.00"),
  price: z.string().trim().regex(/^\d{1,9}(\.\d{1,2})?$/, "Enter a price such as 275000.00").transform(Number),
  imageUrls: z.array(z.url({ protocol: /^https$/ })).max(20),
});

export async function createProperty(form: FormData): Promise<void> {
  // This project-specific guard must reject callers without listing-write access.
  await requireAdmin();

  const { imageUrls, ...details } = fields.parse({
    title: form.get("title"),
    description: form.get("description"),
    addressLine1: form.get("addressLine1"),
    city: form.get("city"),
    postcode: form.get("postcode"),
    price: form.get("price"),
    imageUrls: form.getAll("imageUrl").filter(value => value !== ""),
  });

  const key = randomUUID();
  const slugBase = details.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  // Match the sample listing defaults and price type to your Drizzle schema.
  const listing = {
    ...details,
    reference: key,
    slug: `${slugBase || "property"}-${key}`,
    listingStatus: "sale",
    propertyType: "house",
    bedrooms: 3,
    bathrooms: 1,
    receptions: 1,
    availability: "published",
    featured: true,
    publishedAt: new Date(),
  } satisfies typeof properties.$inferInsert;

  await db.transaction(async tx => {
    const [property] = await tx.insert(properties).values(listing).returning({ id: properties.id });
    if (!property) throw new Error("The insert returned no property ID.");
    if (imageUrls.length > 0) {
      await tx.insert(propertyImages).values(imageUrls.map((url, sortOrder) => ({
        propertyId: property.id,
        url,
        altText: details.title,
        sortOrder,
        isMain: sortOrder === 0,
      })));
    }
  });

  revalidatePath("/");
}
