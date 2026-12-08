"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Button } from "./ui";

const STORAGE_KEY = "bp-cookie-consent";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

function needsConsent() {
  try {
    return !window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return true;
  }
}

export function CookieBanner() {
  const [dismissed, setDismissed] = useState(false);
  const visible = useSyncExternalStore(subscribe, needsConsent, () => false);

  const choose = (value: "accepted" | "essential") => {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // The choice still dismisses the banner when browser storage is unavailable.
    }
    setDismissed(true);
  };

  if (dismissed || !visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-50 p-4 sm:p-6"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-4 rounded-card border border-line bg-card p-5 shadow-lift sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-muted">
          We use essential cookies to run this site. With your consent we may also use
          analytics cookies to understand how the site is used. Read our{" "}
          <Link href="/cookies" className="font-medium text-ink underline underline-offset-2">
            cookie policy
          </Link>
          .
        </p>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={() => choose("essential")}>
            Essential only
          </Button>
          <Button variant="primary" size="sm" onClick={() => choose("accepted")}>
            Accept all
          </Button>
        </div>
      </div>
    </div>
  );
}
