import { PROPERTY_TYPES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { SearchIcon } from "./icons";

type Values = {
  q?: string;
  minPrice?: string;
  maxPrice?: string;
  bedrooms?: string;
  propertyType?: string;
  sort?: string;
};

const bedroomOptions = [
  { value: "", label: "Any beds" },
  { value: "1", label: "1+ beds" },
  { value: "2", label: "2+ beds" },
  { value: "3", label: "3+ beds" },
  { value: "4", label: "4+ beds" },
];

const sortOptions = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Rent: low to high" },
  { value: "price-desc", label: "Rent: high to low" },
  { value: "bedrooms-desc", label: "Most bedrooms" },
];

/**
 * Progressive-enhancement rental property search: a plain GET form to /properties.
 */
export function PropertySearchForm({
  values,
  className,
  compact = false,
}: {
  values?: Values;
  className?: string;
  compact?: boolean;
}) {
  return (
    <form
      method="get"
      action="/properties"
      role="search"
      aria-label="Rental property search"
      className={cn(
        "rounded-card border border-line bg-card shadow-lift",
        compact ? "p-4 sm:p-5" : "p-5 sm:p-6",
        className,
      )}
    >
      <div
        className={cn(
          "grid gap-4",
          compact
            ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-5"
            : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-5",
        )}
      >
        <div className="lg:col-span-2">
          <label htmlFor="search-q" className="block text-sm font-medium text-ink">
            Location or postcode
          </label>
          <input
            id="search-q"
            name="q"
            type="search"
            defaultValue={values?.q ?? ""}
            placeholder="e.g. Shoreditch or E2 8AA"
            className="mt-1.5 block w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
          />
        </div>
        <div>
          <label htmlFor="search-min" className="block text-sm font-medium text-ink">
            Min rent (£ pcm)
          </label>
          <input
            id="search-min"
            name="minPrice"
            type="number"
            min={0}
            step={50}
            defaultValue={values?.minPrice ?? ""}
            placeholder="No min"
            className="mt-1.5 block w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
          />
        </div>
        <div>
          <label htmlFor="search-max" className="block text-sm font-medium text-ink">
            Max rent (£ pcm)
          </label>
          <input
            id="search-max"
            name="maxPrice"
            type="number"
            min={0}
            step={50}
            defaultValue={values?.maxPrice ?? ""}
            placeholder="No max"
            className="mt-1.5 block w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
          />
        </div>
        <div>
          <label htmlFor="search-beds" className="block text-sm font-medium text-ink">
            Bedrooms
          </label>
          <select
            id="search-beds"
            name="bedrooms"
            defaultValue={values?.bedrooms ?? ""}
            className="mt-1.5 block w-full appearance-none rounded-md border border-line bg-white px-3.5 py-2.5 text-sm shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
          >
            {bedroomOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        {!compact ? (
          <div>
            <label htmlFor="search-type" className="block text-sm font-medium text-ink">
              Property type
            </label>
            <select
              id="search-type"
              name="propertyType"
              defaultValue={values?.propertyType ?? ""}
              className="mt-1.5 block w-full appearance-none rounded-md border border-line bg-white px-3.5 py-2.5 text-sm shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
            >
              <option value="">Any type</option>
              {PROPERTY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <input type="hidden" name="sort" defaultValue={values?.sort ?? "newest"} />
        <div className={cn("flex items-end", !compact ? "lg:col-span-4" : "")}>
          <button
            type="submit"
            className="inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-md bg-ink px-5 text-sm font-medium tracking-wide text-white transition-colors hover:bg-ink-soft sm:w-auto"
          >
            <SearchIcon className="h-4 w-4" />
            Search rental properties
          </button>
        </div>
      </div>
    </form>
  );
}

export { sortOptions };
