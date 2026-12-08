"use client";
import { usePathname } from "next/navigation";
export function DummyClient() {
  const pathname = usePathname();
  return <header>client header {pathname ? "" : ""}</header>;
}
