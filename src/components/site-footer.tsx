import Link from "next/link";
import { NAV_ITEMS, SITE_NAME } from "@/lib/constants";
import { getSettings } from "@/lib/settings";
import { Container } from "./ui";
import { Logo } from "./site-header";
import { MailIcon, MapPinIcon, PhoneIcon } from "./icons";

export async function SiteFooter() {
  const settings = await getSettings();
  const year = new Date().getFullYear();

  return (
    <footer className="bg-ink text-white/75">
      <Container className="py-14 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo light />
            <p className="mt-4 max-w-xs text-sm leading-relaxed">
              {settings.tagline ||
                "A premium London lettings and property management agency — honest advice, meticulous marketing and management you can rely on."}
            </p>
            {settings.accreditations.length > 0 ? (
              <ul className="mt-5 space-y-1.5 text-xs text-white/55">
                {settings.accreditations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </div>

          <nav aria-label="Footer — explore">
            <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-white">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Footer — landlords">
            <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-white">
              Landlords
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/landlords#packages" className="transition-colors hover:text-white">
                  Our services
                </Link>
              </li>
              <li>
                <Link href="/landlords#tenant-find-only" className="transition-colors hover:text-white">
                  Tenant Find Only
                </Link>
              </li>
              <li>
                <Link href="/landlords#rent-collection" className="transition-colors hover:text-white">
                  Rent Collection
                </Link>
              </li>
              <li>
                <Link href="/landlords#full-management" className="transition-colors hover:text-white">
                  Full Property Management
                </Link>
              </li>
              <li>
                <Link href="/landlords#enquiry" className="transition-colors hover:text-white">
                  Request a quote
                </Link>
              </li>
            </ul>
          </nav>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-white">
              Contact
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex gap-2.5">
                <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
                <span>
                  {settings.addressLine1}
                  {settings.addressLine2 ? `, ${settings.addressLine2}` : ""}
                  <br />
                  {settings.city} {settings.postcode}
                </span>
              </li>
              <li className="flex gap-2.5">
                <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
                <a href={`tel:${settings.phone.replace(/\s+/g, "")}`} className="transition-colors hover:text-white">
                  {settings.phone}
                </a>
              </li>
              <li className="flex gap-2.5">
                <MailIcon className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
                <a href={`mailto:${settings.email}`} className="transition-colors hover:text-white">
                  {settings.email}
                </a>
              </li>
            </ul>
            {Object.keys(settings.openingHours).length > 0 ? (
              <div className="mt-4 text-xs text-white/55">
                {Object.entries(settings.openingHours).map(([day, hours]) => (
                  <p key={day}>
                    <span className="text-white/75">{day}:</span> {hours}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <p className="text-xs text-white/50">
              © {year} {settings.agencyName} ({SITE_NAME}). Demonstration website — property listings,
              articles and contact details are example content.
            </p>
            <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
              <Link href="/privacy" className="transition-colors hover:text-white">
                Privacy notice
              </Link>
              <Link href="/cookies" className="transition-colors hover:text-white">
                Cookie policy
              </Link>
              <Link href="/terms" className="transition-colors hover:text-white">
                Terms of use
              </Link>
              <Link href="/accessibility" className="transition-colors hover:text-white">
                Accessibility
              </Link>
            </nav>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-white/40">
            Client money protection, redress scheme membership and other accreditations are listed
            above once confirmed by the agency. Lettings are subject to UK letting legislation,
            including the Tenant Fees Act 2019. Nothing on this site constitutes financial or legal
            advice.
          </p>
        </div>
      </Container>
    </footer>
  );
}
