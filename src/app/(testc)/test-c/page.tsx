import { notFound } from "next/navigation";
import { db } from "@/db";
import { sql } from "drizzle-orm";
export const dynamic = "force-dynamic";
export default async function Page() {
  await db.execute(sql`select 1`);
  await new Promise((r) => setTimeout(r, 30));
  notFound();
}
