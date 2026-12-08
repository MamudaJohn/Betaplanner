"use client";

import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";
import { Spinner } from "./ui";

export function SubmitButton({
  children,
  pendingText = "Sending…",
  className,
  variant = "primary",
  size = "md",
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  variant?: "primary" | "accent" | "outline" | "ghost" | "light" | "outlineLight";
  size?: "sm" | "md" | "lg";
}) {
  const { pending } = useFormStatus();
  const variants: Record<string, string> = {
    primary: "bg-ink text-white hover:bg-ink-soft",
    accent: "bg-brass text-ink hover:bg-brass-deep hover:text-white",
    outline: "border border-line bg-card text-ink hover:border-ink hover:bg-stone-soft",
    ghost: "text-ink hover:bg-stone-soft",
    light: "bg-white text-ink hover:bg-stone",
    outlineLight: "border border-white/40 text-white hover:bg-white/10",
  };
  const sizes: Record<string, string> = {
    sm: "px-3.5 py-2 text-sm",
    md: "px-5 py-2.5 text-sm",
    lg: "px-7 py-3.5 text-base",
  };
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "inline-flex w-full items-center justify-center gap-2 rounded-md font-medium tracking-wide transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto",
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {pending ? (
        <>
          <Spinner />
          {pendingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}
