"use client";

import { useEffect, useRef, useState } from "react";

export function CharacterCount({
  name,
  max,
}: {
  name: string;
  max: number;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [length, setLength] = useState(0);

  useEffect(() => {
    const form = ref.current?.closest("form");
    const field = form?.elements.namedItem(name);

    if (!form || !(field instanceof HTMLTextAreaElement)) return;

    const update = () => setLength(field.value.length);
    const reset = () => queueMicrotask(update);

    update();
    field.addEventListener("input", update);
    form.addEventListener("reset", reset);

    return () => {
      field.removeEventListener("input", update);
      form.removeEventListener("reset", reset);
    };
  }, [name]);

  return (
    <p ref={ref} className="text-sm text-muted">
      {length} / {max} characters
    </p>
  );
}

export function FieldErrorLinks({
  issues,
}: {
  issues?: Record<string, string>;
}) {
  const entries = Object.entries(issues ?? {});
  if (!entries.length) return null;

  return (
    <ul className="mt-2 list-disc pl-5">
      {entries.map(([name, message]) => (
        <li key={name}>
          <button
            type="button"
            className="text-left underline"
            onClick={event => {
              const field = event.currentTarget
                .closest("form")
                ?.elements.namedItem(name);

              if (field instanceof HTMLElement) field.focus();
            }}
          >
            {message}
          </button>
        </li>
      ))}
    </ul>
  );
}