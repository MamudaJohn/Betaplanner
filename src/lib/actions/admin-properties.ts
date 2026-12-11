"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, asc, eq, or, sql } from "drizzle-orm";
import {  uploadAndSaveImage,  deleteImage,  isAllowedExternalImageUrl,} from "@/lib/storage";
import { db, properties, propertyImages } from "@/db/listings";
import { propertySchema, zodIssues, type ActionState } from "@/lib/validation";
import {  requirePermission,  requirePhotoEdit,} from "@/lib/access";
import { auditLog } from "@/lib/audit";
import { slugify, sniffImageExtension, toLines } from "@/lib/utils";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB per image

function parsePropertyForm(formData: FormData) {
  return propertySchema.safeParse({
    reference: formData.get("reference"),
    title: formData.get("title"),
    slug: formData.get("slug") || slugify(String(formData.get("title") ?? "")),
    description: formData.get("description"),
    listingStatus: "rent",
    propertyType: formData.get("propertyType"),
    bedrooms: formData.get("bedrooms"),
    bathrooms: formData.get("bathrooms"),
    receptions: formData.get("receptions"),
    price: formData.get("price"),
    priceQualifier: formData.get("priceQualifier") || "pcm",
    addressLine1: formData.get("addressLine1"),
    addressLine2: formData.get("addressLine2"),
    city: formData.get("city"),
    postcode: formData.get("postcode"),
    latitude: formData.get("latitude"),
    longitude: formData.get("longitude"),
    availability: formData.get("availability"),
    featured: formData.get("featured"),
    floorAreaSqFt: formData.get("floorAreaSqFt"),
    councilTaxBand: formData.get("councilTaxBand"),
    epcRating: formData.get("epcRating"),
    tenure: formData.get("tenure"),
    keyFeatures: toLines(formData.get("keyFeatures")),
    feesInfo: formData.get("feesInfo"),
    tenancyInfo: formData.get("tenancyInfo"),
  });
}

export async function upsertPropertyAction(
  id: string | null,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requirePermission(
    "properties.read",
    "properties.write",
  );
  const parsed = parsePropertyForm(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please check the highlighted fields.",
      issues: zodIssues(parsed.error),
    };
  }
  const data = parsed.data;

  if (data.availability !== "draft") {
    await requirePermission("properties.publish");
  }

  const conflicts = await db
    .select({ id: properties.id })
    .from(properties)
    .where(or(eq(properties.reference, data.reference), eq(properties.slug, data.slug)))
    .limit(2);
  if (conflicts.some((c) => c.id !== id)) {
    return {
      ok: false,
      error: "The reference or URL slug is already used by another property.",
      issues: { reference: "Reference or slug already in use" },
    };
  }

  if (id) {
    const existing = await db.query.properties.findFirst({
      where: eq(properties.id, id),
    });
    if (!existing) {
      return { ok: false, error: "Property not found." };
    }

    if (existing.availability !== "draft") {
      await requirePermission("properties.publish");
    }

    const [updated] = await db
      .update(properties)
      .set({
        ...data,
        postcode: data.postcode.toUpperCase(),
        epcRating: data.epcRating ? data.epcRating.toUpperCase() : "",
        councilTaxBand: data.councilTaxBand ? data.councilTaxBand.toUpperCase() : "",
        priceQualifier: data.priceQualifier || "pcm",
        publishedAt:
          data.availability === "published"
            ? (existing.publishedAt ?? new Date())
            : existing.publishedAt,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(properties.id, id),
          eq(properties.updatedAt, existing.updatedAt),
          eq(properties.availability, existing.availability),
        ),
      )
      .returning({ id: properties.id });

      if (!updated) {
        return {
          ok: false,
          error:
            "This property changed while you were saving. Refresh and try again.",
        };
      }


    await auditLog(user, "property.update", "property", id, {
      reference: data.reference,
      availability: data.availability,
    });
    revalidatePath("/admin/properties");
    revalidatePath("/properties");
    revalidatePath("/");
    return {
      ok: true,
      message: "Property saved.",
      redirect: `/admin/properties/${id}?msg=${encodeURIComponent("Property saved.")}`,
    };
  }

  const rawUrls = toLines(formData.get("initialImageUrls"));

  if (rawUrls.some((url) => !isAllowedExternalImageUrl(url))) {
    return {
      ok: false,
      error:
        "Please use valid external HTTPS image URLs or upload photographs directly.",
    };
  }
  const initialFiles = formData.getAll("initialImages")
    .filter((file): file is File => file instanceof File && file.size > 0);

  if (initialFiles.length > 10) {
    return { ok: false, error: "Choose at most 10 photos." };
  }

  const checked = [];
  for (const file of initialFiles) {
    if (file.size > MAX_IMAGE_BYTES) {
      return { ok: false, error: `${file.name} exceeds 5 MiB.` };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = sniffImageExtension(buffer);

    if (!ext) {
      return { ok: false, error: `${file.name} is not a supported image.` };
    }

    checked.push({ file, buffer });
  }


  const [row] = await db
    .insert(properties)
    .values({
      ...data,
      postcode: data.postcode.toUpperCase(),
      epcRating: data.epcRating ? data.epcRating.toUpperCase() : "",
      councilTaxBand: data.councilTaxBand ? data.councilTaxBand.toUpperCase() : "",
      priceQualifier: data.priceQualifier || "pcm",
      publishedAt: data.availability === "published" ? new Date() : null,
      updatedAt: new Date(),
    })
    .returning();

  // If initial image URLs or files were submitted with the creation form:
  
  let sortOrder = 0;
  for (const url of rawUrls) {
    if (isAllowedExternalImageUrl(url)) {
      await db.insert(propertyImages).values({
        propertyId: row.id,
        url,
        altText: `${data.title} photograph`,
        sortOrder: sortOrder++,
        isMain: sortOrder === 1,
      });
    }
  }


  if (checked.length) {
    for (const { file, buffer } of checked) {
      await uploadAndSaveImage(
        "properties",
        buffer,
        async (imageUrl) => {
          await db.insert(propertyImages).values({
            propertyId: row.id,
            url: imageUrl,
            altText: file.name
              .replace(/\.[^.]+$/, "")
              .replace(/[-_]+/g, " "),
            sortOrder,
            isMain: sortOrder === 0,
          });
        },
      );

      sortOrder += 1;
    }
  }

  await auditLog(user, "property.create", "property", row.id, { reference: data.reference });
  revalidatePath("/admin/properties");
  revalidatePath("/properties");
  revalidatePath("/");
  return {
    ok: true,
    message: "Property created.",
    redirect: `/admin/properties/${row.id}?msg=${encodeURIComponent("Property created successfully.")}`,
  };
}

type Availability = "draft" | "published" | "let" | "withdrawn";

export async function setPropertyAvailabilityAction(
  propertyId: string,
  availability: Availability,
): Promise<void> {
  const user = await requirePermission(
    "properties.read",
    "properties.publish",
  );
  const existing = await db.query.properties.findFirst({
    where: eq(properties.id, propertyId),
  });
  if (!existing) redirect("/admin/properties");

  const publishedAt =
    availability === "published" && !existing.publishedAt
      ? new Date()
      : existing.publishedAt;

  await db
    .update(properties)
    .set({ availability, publishedAt, updatedAt: new Date() })
    .where(eq(properties.id, propertyId));

  await auditLog(
    user,
    availability === "published" ? "property.publish" : "property.update",
    "property",
    propertyId,
    { availability },
  );
  revalidatePath("/admin/properties");
  revalidatePath("/properties");
  redirect(
    `/admin/properties?msg=${encodeURIComponent(`Property marked as “${availability}”.`)}`,
  );
}

export async function deletePropertyAction(propertyId: string): Promise<void> {
  const user = await requirePermission(
    "properties.read",
    "properties.delete",
  );
  const existing = await db.query.properties.findFirst({
    where: eq(properties.id, propertyId),
    with: { images: true },
  });
  if (!existing) redirect("/admin/properties");

  await db.delete(properties).where(eq(properties.id, propertyId));

  for (const img of existing.images) {
    try {
      await deleteImage("properties", img.url);
    } catch (error) {
      console.error(
        "[media] Failed to delete property image",
        error,
      );
    }
  }

  await auditLog(user, "property.delete", "property", propertyId, {
    reference: existing.reference,
  });
  revalidatePath("/admin/properties");
  redirect("/admin/properties?msg=Property+deleted");
}

export async function uploadPropertyImagesAction(
  propertyIdOrFormData: string | FormData,
  maybeFormData?: FormData,
): Promise<void> {
  const user = await requirePermission(
  "properties.read",
  "properties.write",
);
  const formData =
    maybeFormData instanceof FormData
      ? maybeFormData
      : propertyIdOrFormData instanceof FormData
        ? propertyIdOrFormData
        : new FormData();
  const propertyId =
    typeof propertyIdOrFormData === "string"
      ? propertyIdOrFormData
      : String(formData.get("propertyId") ?? "");

  if (!propertyId || propertyId.length !== 36) {
    redirect("/admin/properties");
  }

  const existing = await db.query.properties.findFirst({
    where: eq(properties.id, propertyId),
  });
  if (!existing) redirect("/admin/properties");

  await requirePhotoEdit(propertyId);

  const files = formData
    .getAll("images")
    .filter((f): f is File => f instanceof File && f.size > 0);

  // Also check if any image URLs were entered:
  const rawUrls = toLines(formData.get("imageUrls"));
  const singleUrl = String(formData.get("imageUrl") ?? "").trim();
  if (singleUrl) rawUrls.push(singleUrl);

  if (rawUrls.some((url) => !isAllowedExternalImageUrl(url))) {
    redirect(
      `/admin/properties/${propertyId}?err=${encodeURIComponent(
        "Only valid external HTTPS image URLs are permitted.",
      )}`,
    );
  }

  if (files.length === 0 && rawUrls.length === 0) {
    redirect(
      `/admin/properties/${propertyId}?err=${encodeURIComponent("Select at least one image file or enter an image URL.")}`,
    );
  }


  const [{ n }] = await db
    .select({ n: sql<number>`count(*)` })
    .from(propertyImages)
    .where(eq(propertyImages.propertyId, propertyId));
  let sortOrder = Number(n ?? 0);

  let uploaded = 0;
  const errors: string[] = [];

  // 1. Process files
  for (const file of files.slice(0, 15)) {
    if (file.size > MAX_IMAGE_BYTES) {
      errors.push(`${file.name}: larger than 5 MiB`);
      continue;
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    // Validate the actual bytes
    const ext = sniffImageExtension(buffer, file.name, file.type);
    if (!ext) {
      errors.push(`${file.name}: not a valid JPEG, PNG or WebP image`);
      continue;
    }
    try {
      await uploadAndSaveImage(
        "properties",
        buffer,
        async (imageUrl) => {
          await db.insert(propertyImages).values({
            propertyId,
            url: imageUrl,
            altText: file.name
              .replace(/\.[^.]+$/, "")
              .replace(/[-_]+/g, " "),
            sortOrder,
            isMain: false,
          });
        },
      );

      sortOrder += 1;
      uploaded += 1;
    } catch (error) {
      console.error(
        "[media] Property image upload failed",
        error,
      );

      errors.push(`${file.name}: upload failed`);
    }
  }

  // 2. Process image URLs
  const altText = String(formData.get("altText") ?? "").trim() || `${existing.title} photograph`;
  for (const url of rawUrls) {
    if (isAllowedExternalImageUrl(url)) {
      await db.insert(propertyImages).values({
        propertyId,
        url,
        altText,
        sortOrder: sortOrder++,
        isMain: false,
      });
      uploaded += 1;
    }
  }

  // Promote the first image to "main" if the property has none.
  const mains = await db
    .select({ id: propertyImages.id })
    .from(propertyImages)
    .where(and(eq(propertyImages.propertyId, propertyId), eq(propertyImages.isMain, true)))
    .limit(1);
  if (mains.length === 0) {
    const first = await db.query.propertyImages.findFirst({
      where: eq(propertyImages.propertyId, propertyId),
      orderBy: [asc(propertyImages.sortOrder), asc(propertyImages.createdAt)],
    });
    if (first) {
      await db
        .update(propertyImages)
        .set({ isMain: true })
        .where(eq(propertyImages.id, first.id));
    }
  }

  await auditLog(user, "property.image.upload", "property", propertyId, {
    uploaded,
    errors,
  });
  revalidatePath(`/admin/properties/${propertyId}`);
  revalidatePath("/properties");

  const msg = uploaded > 0 ? `Added ${uploaded} photograph${uploaded === 1 ? "" : "s"}.` : "No photographs were added.";
  const err = errors.length > 0 ? `&err=${encodeURIComponent(errors.join("; "))}` : "";
  redirect(`/admin/properties/${propertyId}?msg=${encodeURIComponent(msg)}${err}`);
}

export async function addImageByUrlAction(
  propertyIdOrFormData: string | FormData,
  maybeFormData?: FormData,
): Promise<void> {
  const user = await requirePermission(
  "properties.read",
  "properties.write",
);
  const formData =
    maybeFormData instanceof FormData
      ? maybeFormData
      : propertyIdOrFormData instanceof FormData
        ? propertyIdOrFormData
        : new FormData();
  const propertyId =
    typeof propertyIdOrFormData === "string"
      ? propertyIdOrFormData
      : String(formData.get("propertyId") ?? "");

  if (!propertyId || propertyId.length !== 36) {
    redirect("/admin/properties");
  }

  const existing = await db.query.properties.findFirst({
    where: eq(properties.id, propertyId),
  });
  if (!existing) redirect("/admin/properties");

  await requirePhotoEdit(propertyId);

  const url = String(formData.get("url") ?? "").trim();
  const altText = String(formData.get("altText") ?? "").trim() || `${existing.title} photograph`;

  if (!isAllowedExternalImageUrl(url)) {
    redirect(
      `/admin/properties/${propertyId}?err=${encodeURIComponent(
        "Enter a valid external HTTPS image URL or upload a photograph directly.",
      )}`,
    );
  }

  const [{ n }] = await db
    .select({ n: sql<number>`count(*)` })
    .from(propertyImages)
    .where(eq(propertyImages.propertyId, propertyId));
  const sortOrder = Number(n ?? 0);

  const [inserted] = await db
    .insert(propertyImages)
    .values({
      propertyId,
      url,
      altText,
      sortOrder,
      isMain: sortOrder === 0,
    })
    .returning();

  // If property currently has no main image, set it
  const mains = await db
    .select({ id: propertyImages.id })
    .from(propertyImages)
    .where(and(eq(propertyImages.propertyId, propertyId), eq(propertyImages.isMain, true)))
    .limit(1);
  if (mains.length === 0) {
    await db.update(propertyImages).set({ isMain: true }).where(eq(propertyImages.id, inserted.id));
  }

  await auditLog(user, "property.image.add_url", "property", propertyId, { url });
  revalidatePath(`/admin/properties/${propertyId}`);
  revalidatePath("/properties");
  redirect(`/admin/properties/${propertyId}?msg=${encodeURIComponent("Photograph added to gallery.")}`);
}

export async function setMainImageAction(imageId: string): Promise<void> {
  const user = await requirePermission(
  "properties.read",
  "properties.write",
);
  const img = await db.query.propertyImages.findFirst({
    where: eq(propertyImages.id, imageId),
  });
  if (!img) redirect("/admin/properties");

  await requirePhotoEdit(img.propertyId);

  await db
    .update(propertyImages)
    .set({ isMain: false })
    .where(eq(propertyImages.propertyId, img.propertyId));
  await db.update(propertyImages).set({ isMain: true }).where(eq(propertyImages.id, imageId));

  await auditLog(user, "property.image.set_main", "property", img.propertyId, { imageId });
  revalidatePath(`/admin/properties/${img.propertyId}`);
  redirect(`/admin/properties/${img.propertyId}?msg=Main+image+updated`);
}

export async function reorderImageAction(
  imageId: string,
  direction: "up" | "down",
): Promise<void> {
  const user = await requirePermission(
  "properties.read",
  "properties.write",
);
  const img = await db.query.propertyImages.findFirst({
    where: eq(propertyImages.id, imageId),
  });
  if (!img) redirect("/admin/properties");

  await requirePhotoEdit(img.propertyId);

  const siblings = await db.query.propertyImages.findMany({
    where: eq(propertyImages.propertyId, img.propertyId),
    orderBy: [asc(propertyImages.sortOrder), asc(propertyImages.createdAt)],
  });
  const idx = siblings.findIndex((s) => s.id === imageId);
  const swapWith = direction === "up" ? idx - 1 : idx + 1;
  if (idx === -1 || swapWith < 0 || swapWith >= siblings.length) {
    redirect(`/admin/properties/${img.propertyId}`);
  }
  const a = siblings[idx];
  const b = siblings[swapWith];
  await db.update(propertyImages).set({ sortOrder: b.sortOrder }).where(eq(propertyImages.id, a.id));
  await db.update(propertyImages).set({ sortOrder: a.sortOrder }).where(eq(propertyImages.id, b.id));
  redirect(`/admin/properties/${img.propertyId}`);
}

export async function deletePropertyImageAction(imageId: string): Promise<void> {
  const user = await requirePermission(
  "properties.read",
  "properties.write",
);
  const img = await db.query.propertyImages.findFirst({
    where: eq(propertyImages.id, imageId),
  });
  if (!img) redirect("/admin/properties");

  await requirePhotoEdit(img.propertyId);

  await db.delete(propertyImages).where(eq(propertyImages.id, imageId));
  try {
    await deleteImage("properties", img.url);
  } catch (error) {
    console.error(
      "[media] Failed to delete property image",
      error,
    );
  }

  // If we just deleted the main image, promote the next available image
  if (img.isMain) {
    const nextFirst = await db.query.propertyImages.findFirst({
      where: eq(propertyImages.propertyId, img.propertyId),
      orderBy: [asc(propertyImages.sortOrder), asc(propertyImages.createdAt)],
    });
    if (nextFirst) {
      await db.update(propertyImages).set({ isMain: true }).where(eq(propertyImages.id, nextFirst.id));
    }
  }

  await auditLog(user, "property.image.delete", "property", img.propertyId, { imageId });
  redirect(`/admin/properties/${img.propertyId}?msg=Image+removed`);
}
