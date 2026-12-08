"use client";

import { useCallback, useEffect, useState } from "react";
import type { PropertyImage } from "@/db/schema";
import { cn } from "@/lib/utils";
import { ArrowRightIcon } from "./icons";

/**
 * Accessible property image gallery: main image with previous/next controls
 * and a thumbnail strip. All controls are native buttons for keyboard use.
 */
export function PropertyGallery({ images }: { images: PropertyImage[] }) {
  const [index, setIndex] = useState(0);
  const count = images.length;

  const go = useCallback(
    (next: number) => setIndex((prev) => (next + count) % count),
    [count],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(index - 1);
      if (e.key === "ArrowRight") go(index + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  if (count === 0) {
    return (
      <div className="grid aspect-[16/10] place-items-center rounded-card border border-line bg-stone-soft font-serif text-xl text-muted/50">
        No photographs yet
      </div>
    );
  }

  const current = images[Math.min(index, count - 1)];

  return (
    <div>
      <div className="relative overflow-hidden rounded-card border border-line bg-stone-soft">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.url}
          alt={current.altText || "Property photograph"}
          className="aspect-[16/10] w-full object-cover"
        />
        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Previous photograph"
              className="absolute left-3 top-1/2 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-ink shadow-soft transition-colors hover:bg-white"
            >
              <ArrowRightIcon className="h-5 w-5 rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Next photograph"
              className="absolute right-3 top-1/2 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-ink shadow-soft transition-colors hover:bg-white"
            >
              <ArrowRightIcon className="h-5 w-5" />
            </button>
            <p
              aria-live="polite"
              className="absolute bottom-3 right-3 rounded-full bg-ink/70 px-3 py-1 text-xs font-medium text-white"
            >
              {index + 1} / {count}
            </p>
          </>
        ) : null}
      </div>

      {count > 1 ? (
        <ul className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-6" aria-label="Photograph thumbnails">
          {images.map((img, i) => (
            <li key={img.id}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photograph ${i + 1}`}
                aria-current={i === index}
                className={cn(
                  "block aspect-[4/3] w-full overflow-hidden rounded-md border bg-stone-soft transition-all",
                  i === index
                    ? "border-brass-deep ring-2 ring-brass/30"
                    : "border-line opacity-70 hover:opacity-100",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
