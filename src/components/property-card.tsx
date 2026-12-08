import Link from "next/link";
import type { Property, PropertyImage } from "@/db/schema";
import { AVAILABILITY_LABELS } from "@/lib/constants";
import { formatPrice, cn } from "@/lib/utils";
import { Badge } from "./ui";
import { BathIcon, BedIcon, RulerIcon, SofaIcon } from "./icons";

export type PropertyWithImages = Property & { images: PropertyImage[] };

export function mainImageOf(images: PropertyImage[]): PropertyImage | null {
  if (images.length === 0) return null;
  return images.find((img) => img.isMain) ?? images[0];
}

export function PropertyCard({
  property,
  className,
}: {
  property: PropertyWithImages;
  className?: string;
}) {
  const main = mainImageOf(property.images);
  const isLet = property.availability === "let";

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-card border border-line bg-card shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift",
        className,
      )}
    >
      <Link
        href={`/properties/${property.slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-stone-soft"
        aria-label={`View ${property.title}`}
      >
        {main ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={main.url}
            alt={main.altText || property.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="grid h-full place-items-center font-serif text-2xl text-muted/50">
            {property.reference}
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <Badge tone="brass">To let</Badge>
          {isLet ? (
            <Badge tone="info">
              {AVAILABILITY_LABELS[property.availability]}
            </Badge>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-lg font-semibold text-ink">
          <Link
            href={`/properties/${property.slug}`}
            className="hover:text-brass-deep hover:underline hover:underline-offset-4"
          >
            {formatPrice(property.price, {
              qualifier: property.priceQualifier,
            })}
          </Link>
        </p>
        <h3 className="mt-1 font-medium leading-snug text-ink">
          <Link
            href={`/properties/${property.slug}`}
            className="hover:text-brass-deep hover:underline hover:underline-offset-4"
          >
            {property.title}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-muted">
          {property.addressLine1}, {property.city} {property.postcode}
        </p>

        <ul className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 text-xs text-muted">
          <li className="inline-flex items-center gap-1.5">
            <BedIcon className="h-4 w-4 text-brass-deep" />
            {property.bedrooms} bed{property.bedrooms === 1 ? "" : "s"}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <BathIcon className="h-4 w-4 text-brass-deep" />
            {property.bathrooms} bath{property.bathrooms === 1 ? "" : "s"}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <SofaIcon className="h-4 w-4 text-brass-deep" />
            {property.receptions} rec.
          </li>
          {property.floorAreaSqFt ? (
            <li className="inline-flex items-center gap-1.5">
              <RulerIcon className="h-4 w-4 text-brass-deep" />
              {property.floorAreaSqFt.toLocaleString("en-GB")} sq ft
            </li>
          ) : null}
        </ul>
        <p className="mt-3 text-xs uppercase tracking-wider text-muted/80">
          Ref. {property.reference}
        </p>
      </div>
    </article>
  );
}
