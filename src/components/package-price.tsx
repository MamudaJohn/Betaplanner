import type { Package } from "@/db/schema";

type PriceablePackage = Pick<
  Package,
  "priceType" | "priceValue" | "priceValueMax" | "priceSuffix" | "vatNote"
>;

/** Renders a package price in a consistent, transparent way (incl. ranges). */
export function PackagePrice({
  pkg,
  prefix,
}: {
  pkg: PriceablePackage;
  prefix?: string;
}) {
  if (pkg.priceType === "poa" || pkg.priceValue == null) {
    return <p className="font-serif text-2xl font-semibold text-ink">Price on application</p>;
  }
  const hasRange = pkg.priceValueMax != null && pkg.priceValueMax > pkg.priceValue;
  const range = hasRange ? `–${pkg.priceValueMax!.toLocaleString("en-GB")}` : "";
  // One-off fees may be expressed without a currency symbol (e.g. "3 weeks of rent").
  const value =
    pkg.priceType === "percentage"
      ? `${pkg.priceValue.toLocaleString("en-GB")}${range}%`
      : pkg.priceType === "fixed_once"
        ? `${pkg.priceValue.toLocaleString("en-GB")}${range}`
        : `£${pkg.priceValue.toLocaleString("en-GB")}${range}`;
  const suffix = pkg.priceSuffix || (pkg.priceType === "percentage" ? "of annual rent" : "");
  const defaultPrefix = pkg.priceType === "fixed_once" ? "" : "From";
  const resolvedPrefix = prefix ?? defaultPrefix;
  return (
    <p className="text-ink">
      {resolvedPrefix ? <span className="text-sm text-muted">{resolvedPrefix} </span> : null}
      <span className="font-serif text-2xl font-semibold">{value}</span>
      {suffix ? <span className="ml-1 text-sm text-muted"> {suffix}</span> : null}
    </p>
  );
}

export function PackageVatNote({ vatNote }: { vatNote: string }) {
  return <p className="mt-1 text-xs text-muted">{vatNote}</p>;
}
