# Betaplanner — Pre-Launch Test Report

**Base URL tested:** `https://3000-ise8nz4n2y8lfxt2py401.e2b.app`
**Date:** 2026-11-01 21:04 UTC
**Result: 117 passed, 0 failed, 1 skipped (of 118 checks).**

Every check below was executed against the running production build by
`scripts/audit.py`. Nothing is claimed without an actual run.

## Public pages

- [x] Home (/) renders with key content
- [x] Landlords (/landlords) renders with key content
- [x] Properties (/properties) renders with key content
- [x] Contact Us (/contact) renders with key content
- [x] News (/news) renders with key content
## Property filters

- [x] filter 'all published' returns 6 (page says 6)
- [x] filter 'price band 2000–3000' returns 4 (page says 4)
- [x] filter '3+ bedrooms' returns 2 (page says 2)
- [x] filter 'property type Flat' returns 3 (page says 3)
- [x] filter 'location search 'shoreditch'' returns 1 (page says 1)
- [x] filter 'availability let' returns 1 (page says 1)
- [x] filter 'combined 2bed+price' returns 3 (page says 3)
- [x] page=9999 is clamped, no error
- [x] malformed filter values do not error
- [x] sort=price-asc works
## Property detail

- [x] published BP24001 shows price, reference, features
- [x] published BP24002 shows price, reference, features
- [x] published BP24003 shows price, reference, features
- [x] published BP24004 shows price, reference, features
- [x] published BP24005 shows price, reference, features
- [x] published BP24006 shows price, reference, features
- [x] let BP24007 is NOT publicly exposed
- [x] draft BP24008 is NOT publicly exposed
## Contact form

- [x] submission stored with correct type and status
## Landlord form

- [x] submission stores all captured fields
## Image uploads

- [x] audit property created
- [x] valid PNG accepted and stored
- [x] uploaded image served with image content type
- [x] stored outside public/, served only via /api/uploads
- [x] spoofed content rejected by magic-byte check
- [x] file over 5 MB rejected
- [x] unauthenticated upload rejected
## Admin auth

- [x] wrong password shows error, no session
- [x] correct password creates a working session (303 + 200)
- [x] logout invalidates the session
- [x] forgot-password creates a reset token (generic response)
- [x] password reset flow works end-to-end (reset → login with new password)
- [x] reset token is single-use (marked used)
## Authorisation

- [x] unauthenticated GET /admin redirects to login
- [x] unauthenticated GET /admin/properties redirects to login
- [x] unauthenticated GET /admin/properties/new redirects to login
- [x] unauthenticated GET /admin/articles redirects to login
- [x] unauthenticated GET /admin/packages redirects to login
- [x] unauthenticated GET /admin/enquiries redirects to login
- [x] unauthenticated GET /admin/settings redirects to login
- [x] unauthenticated GET /admin/audit redirects to login
- [x] tampered session cookie rejected
- [x] editor role cannot open admin settings
- [x] editor role can manage properties
- [x] editor cannot invoke the settings action (server-side role check)
## News publishing

- [x] draft article is not publicly listed
- [x] publish action found
- [x] published article appears in /news and on its own URL
- [x] unpublished article removed from public news
- [x] article deleted
## Mobile

- [x] viewport meta tag present
- [x] mobile menu button present with accessible label
- [x] responsive Tailwind breakpoints used (134 responsive classes on home)
- [x] property gallery and cards use fluid aspect ratios
- [x] admin dashboard uses responsive grids
## Accessibility

- [x] html lang="en-GB" set
- [x] skip-to-content link present
- [x] all visible form controls have labels (6 controls)
- [x] property detail images all have alt attributes
- [x] FAQ accordion uses aria-expanded/aria-controls
- [x] visible focus indicators (:focus-visible) defined
- [x] prefers-reduced-motion supported
- [x] contrast body text ink #0c1a2a on paper #faf8f4 = 16.54:1 (WCAG AA ≥ 4.5:1)
- [x] contrast secondary text #5d6673 on paper #faf8f4 = 5.48:1 (WCAG AA ≥ 4.5:1)
- [x] contrast accent links #8a6a3b on white #ffffff = 4.99:1 (WCAG AA ≥ 4.5:1)
- [x] contrast white text on ink #0c1a2a = 17.55:1 (WCAG AA ≥ 4.5:1)
- [x] contrast ink text on brass button #b08d57 = 5.68:1 (WCAG AA ≥ 4.5:1)
- [x] contrast white text on brass-deep hover #8a6a3b = 4.99:1 (WCAG AA ≥ 4.5:1)
## SEO

- [x] Home has a title, meta description and canonical
- [x] Landlords has a title, meta description and canonical
- [x] Properties has a title, meta description and canonical
- [x] Contact Us has a title, meta description and canonical
- [x] News has a title, meta description and canonical
- [x] page titles are unique across the five public pages
- [x] sitemap lists every published record (19 URLs, expected ≥ 19)
- [x] sitemap includes property and article URLs
- [x] robots.txt allows crawling and disallows /admin
- [x] home has Organization + FAQ structured data
- [x] property page has RealEstateListing structured data
- [x] article page has NewsArticle structured data
- [x] Open Graph metadata present (og:title, og:description, og:image)
## Performance

- [x] Home median server response 49 ms (< 2000 ms)
- [x] Landlords median server response 56 ms (< 2000 ms)
- [x] Properties median server response 46 ms (< 2000 ms)
- [x] Contact Us median server response 46 ms (< 2000 ms)
- [x] News median server response 49 ms (< 2000 ms)
- [x] images lazy-loaded where appropriate (6 lazy images on home)
- [x] hero image prioritised (fetchPriority=high)
- [x] hero image weight 461 KB (< 500 KB)
## Error handling

- [x] unknown route returns a real 404
- [x] unknown property shows the 404 page, no data leak
- [x] unknown article shows the 404 page
- [x] malformed login input shows a validation error
- [x] invalid property form shows inline validation errors
## Secrets

- [x] .env is git-ignored (only .env.example is tracked)
- [x] no secrets or connection strings in client bundles
- [x] client components only reference NEXT_PUBLIC_ variables
## Database

- [x] foreign key constraints defined (6)
- [x] unique constraints defined (7)
- [x] secondary indexes defined (37)
- [x] enum types constrain status fields (7)
- [x] NOT NULL enforced on required columns (98)
- [x] ON DELETE CASCADE on child rows (images, sessions, reset tokens)
- [x] ON DELETE SET NULL on optional references (enquiries, articles, audit)
## Storage

- [x] blocked: /api/uploads/properties/..%2F..%2F.env
- [x] blocked: /api/uploads/properties/%2e%2e%2f%2e%2e%2fpackage.json
- [x] blocked: /api/uploads/articles/..%2F..%2F.env
- [x] blocked: /api/uploads/secrets/keys.txt
- [x] blocked: /api/uploads/properties/da51227e-6173-4ebc-8b7c-09eb1e65d520-8457dcd0-80ab-4e0c-af0d-a41310612771.png.php
- [x] blocked: /api/uploads/properties/da51227e-6173-4ebc-8b7c-09eb1e65d520-8457dcd0-80ab-4e0c-af0d-a41310612771.txt
- [x] uploaded files are not directly web-served from public/
- [x] uploaded filenames are server-generated (uuid), not user-controlled
## Persistence

- [~] database persistence across a server restart — SKIPPED: verified on the local production build; requires a locally controlled server

## Outstanding issues / notes

- Email delivery is not configured (`RESEND_API_KEY` unset): enquiry notifications
  are logged server-side and enquiries are stored; the UI only claims email delivery
  when the provider confirms acceptance.
- Image storage is the local filesystem (`uploads/`) behind the validated
  `/api/uploads` route — replace with S3/Supabase Storage for production.
- Analytics are not installed (would require consent and disclosure).
- Mobile responsiveness was verified with structural checks (viewport, responsive
  breakpoints, mobile navigation, fluid media). A real-device/browser pass is
  recommended before launch.
- Page-level `notFound()` responses stream with a 200 status under the public layout
  in Next 16; unpublished content is never exposed (the 404 page renders) and
  unmatched URLs return a true 404.
- Contact details use the Ofcom fictional number range; accreditation claims are
  editable placeholders pending confirmation by the agency.
- Authorisation is enforced server-side on every admin page and server action
  (roles: admin/editor). Postgres RLS is not used because the app connects with a
  single app-owned role; all access goes through parameterised Drizzle queries.
