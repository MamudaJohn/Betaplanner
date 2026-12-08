import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function Page() {
  await new Promise((r) => setTimeout(r, 30));
  notFound();
}
