"use server";

import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { enquiries } from "@/db/schema";
import {  contactSchema,  landlordEnquirySchema,  viewingEnquirySchema,  zodIssues,  type ActionState,} from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";
import { sendEmail } from "@/lib/email";
import { getClientIp } from "@/lib/auth";

async function requestMeta() {
  const h = await headers();
  return {
    ip: await getClientIp(),
    userAgent: h.get("user-agent"),
  };
}

function tooMany(): ActionState {
  return {
    ok: false,
    error: "You've sent several enquiries recently. Please try again in a few minutes.",
  };
}

/** Notify the agency inbox; returns true only on confirmed provider acceptance. */
async function notifyAgency(subject: string, lines: string[], replyTo: string) {
  const settings = await getSettings();
  if (!settings.email) {
    console.warn("Agency notification email is not configured (settings.email).");
    return false;
  }
  const result = await sendEmail({
    to: settings.email,
    subject,
    text: lines.join("\n"),
    html: `<pre style="font-family:inherit;white-space:pre-wrap">${lines.join("\n")}</pre>`,
    replyTo,
  });
  return result.sent;
}

export async function submitContactEnquiry(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  console.log("[submitContactEnquiry] called with:", {
    name: formData.get("name"),
    email: formData.get("email"),
    category: formData.get("category"),
    website: formData.get("website"),
    message: formData.get("message"),
  });
  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    category: formData.get("category"),
    propertyReference: formData.get("propertyReference"),
    message: formData.get("message"),
    website: formData.get("website"),
  });
  console.log("[submitContactEnquiry] validation success:", parsed.success);
  if (!parsed.success) {
    console.log("[submitContactEnquiry] validation error:", parsed.error.format());
  }
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please check the highlighted fields and try again.",
      issues: zodIssues(parsed.error),
    };
  }
  const data = parsed.data;
  // Honeypot: silently discard bot submissions.
  if (data.website) return { ok: true };

  const { ip, userAgent } = await requestMeta();
    if (!(await rateLimit(`contact:${ip ?? "anonymous"}`))) {
    return tooMany();
  }

  const [row] = await db.insert(enquiries).values({
      type: data.category,
      name: data.name,
      email: data.email,
      phone: data.phone ?? "",
      message: data.message,
      propertyReference: data.propertyReference || null,
      ipAddress: ip,
      userAgent,
      source: "contact-form",
    }).returning();
  console.log("[submitContactEnquiry] successfully inserted enquiry ID:", row?.id);

  const sent = await notifyAgency(
    `New website enquiry (${data.category}) — ${data.name}`,
    [
      "A new enquiry was submitted on the Betaplanner website.",
      "",
      `Enquiry ID: ${row.id}`,
      `Type: ${data.category}`,
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      `Phone: ${data.phone || "—"}`,
      data.propertyReference ? `Property reference: ${data.propertyReference}` : null,
      "",
      "Message:",
      data.message,
    ].filter((l): l is string => l !== null),
    data.email,
  );

  if (sent) {
    await db.update(enquiries).set({ emailSent: true }).where(eq(enquiries.id, row.id));
  }

  return {
    ok: true,
    message: sent
      ? "and our team has been notified by email"
      : "and our team will see it in the enquiries dashboard",
  };
}

export async function submitLandlordEnquiry(  _prev: ActionState,  formData: FormData,): Promise<ActionState> {
  const parsed = landlordEnquirySchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    postcode: formData.get("postcode"),
    numberOfProperties: formData.get("numberOfProperties"),
    desiredService: formData.get("desiredService"),
    preferredContactMethod: formData.get("preferredContactMethod"),
    message: formData.get("message"),
    website: formData.get("website"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please check the highlighted fields and try again.",
      issues: zodIssues(parsed.error),
    };
  }
  const data = parsed.data;
  if (data.website) return { ok: true };

  const { ip, userAgent } = await requestMeta();
    if (!(await rateLimit(`landlord:${ip ?? "anonymous"}`))) {
    return tooMany();
  }

  const [row] = await db.insert(enquiries).values({
      type: "landlord",
      name: data.name,
      email: data.email,
      phone: data.phone,
      message: data.message,
      postcode: data.postcode,
      numberOfProperties: data.numberOfProperties,
      desiredService: data.desiredService,
      preferredContactMethod: data.preferredContactMethod,
      ipAddress: ip,
      userAgent,
      source: "landlords-page",
    }).returning();

  const sent = await notifyAgency(
    `New landlord enquiry — ${data.name} (${data.postcode})`,
    [
      "A landlord submitted a quote request on the Betaplanner website.",
      "",
      `Enquiry ID: ${row.id}`,
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      `Phone: ${data.phone}`,
      `Property postcode: ${data.postcode}`,
      `Number of properties: ${data.numberOfProperties}`,
      `Desired service: ${data.desiredService}`,
      `Preferred contact method: ${data.preferredContactMethod}`,
      data.message ? "" : null,
      data.message ? `Notes: ${data.message}` : null,
    ].filter((l): l is string => l !== null),
    data.email,
  );

  if (sent) {
    await db.update(enquiries).set({ emailSent: true }).where(eq(enquiries.id, row.id));
  }

  return { ok: true };
}

export async function submitViewingEnquiry(  _prev: ActionState,  formData: FormData,): Promise<ActionState> {
  const parsed = viewingEnquirySchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    preferredDate: formData.get("preferredDate"),
    message: formData.get("message"),
    propertyId: formData.get("propertyId"),
    propertyReference: formData.get("propertyReference"),
    website: formData.get("website"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please check the highlighted fields and try again.",
      issues: zodIssues(parsed.error),
    };
  }
  const data = parsed.data;
  if (data.website) return { ok: true };

  const { ip, userAgent } = await requestMeta();
    if (!(await rateLimit(`viewing:${ip ?? "anonymous"}`))) {
    return tooMany();
  }

  const [row] = await db.insert(enquiries).values({
      type: "viewing",
      name: data.name,
      email: data.email,
      phone: data.phone,
      message: data.preferredDate
        ? `Preferred time: ${data.preferredDate}\n\n${data.message}`
        : data.message,
      propertyId: data.propertyId,
      propertyReference: data.propertyReference,
      ipAddress: ip,
      userAgent,
      source: "property-page",
    }).returning();

  const sent = await notifyAgency(
    `Viewing request — ${data.propertyReference} — ${data.name}`,
    [
      "A viewing request was submitted on the Betaplanner website.",
      "",
      `Enquiry ID: ${row.id}`,
      `Property: ${data.propertyReference}`,
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      `Phone: ${data.phone}`,
      data.preferredDate ? `Preferred time: ${data.preferredDate}` : null,
      "",
      "Message:",
      data.message,
    ].filter((l): l is string => l !== null),
    data.email,
  );

  if (sent) {
    await db.update(enquiries).set({ emailSent: true }).where(eq(enquiries.id, row.id));
  }

  return { ok: true };
}
