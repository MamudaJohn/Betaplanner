# Betaplanner — Premium UK Estate Agency Website

A complete, production-oriented estate agency platform for a London property business:
public marketing site, database-driven property search, landlord lead generation,
editorial news, and a secure administrative dashboard — built with Next.js (App Router),
TypeScript, PostgreSQL and Drizzle ORM.

> **Demonstration data:** all properties, articles, packages, enquiries and contact
> details in this repository are clearly-marked example content. Replace them before
> going live — especially contact details, pricing and accreditation claims.

---

## 1. Visual direction & sitemap

**Visual identity.** A restrained premium system: deep navy ink (`#0c1a2a`) on warm
paper white (`#faf8f4`), soft stone neutrals, and a single brass accent (`#b08d57`).
Fraunces (serif) carries the heading hierarchy; Inter carries UI and body text.
Generous whitespace, hairline borders, soft shadows and subtle scroll-reveal
animations (disabled under `prefers-reduced-motion`).

**Sitemap**

| URL | Purpose |
| --- | --- |
| `/` | Home — hero, property search, featured listings, packages, benefits, process, FAQ, CTA |
| `/landlords` | Landlord services — 3 packages, comparison table, enquiry form |
| `/properties` | Searchable, filterable, paginated listings |
| `/properties/[slug]` | Listing detail — gallery, features, fees/tenancy info, viewing enquiry, similar homes |
| `/contact` | Contact details, opening hours, service area, contact form |
| `/news` | Editorial index — DB-driven, reachable directly but not in the main navigation |
| `/news/[slug]` | Article page with related articles and structured data |
| `/privacy` `/cookies` `/terms` `/accessibility` | UK legal & compliance pages |
| `/admin` | Secure dashboard (not linked publicly) — sign-in at `/admin/login` |
| `/sitemap.xml` `/robots.txt` | SEO |

## 2. Technical architecture

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, server components + server actions.
- **Database:** PostgreSQL accessed exclusively through Drizzle ORM (`src/db/schema.ts`), parameterised queries only.
- **Auth:** bcrypt-hashed passwords, server-side sessions (random token, SHA-256 hash at rest, HMAC-signed httpOnly cookie), password reset tokens (single-use, 1-hour expiry). All admin pages and every mutation re-check authorisation on the server; roles: `admin`, `editor`.
- **Storage:** uploaded images are written to the server-side `uploads/` directory and served through `/api/uploads/[...path]` with strict folder/filename validation (no path traversal) and immutable cache headers. In production you may swap this for S3/Supabase Storage — the action layer is the only place that touches the filesystem.
- **Email:** `src/lib/email.ts` sends via the Resend API when `RESEND_API_KEY` is set. Without a key, notifications are logged server-side and enquiries are still stored. The UI never claims an email was sent unless the provider confirmed acceptance (`enquiries.email_sent`).
- **Validation:** every form (public and admin) is validated server-side with Zod; client-side errors are displayed inline.
- **Spam protection:** honeypot field + per-IP in-memory rate limiting on all public forms.
- **Audit:** important admin actions (create/update/delete/publish, settings, auth events) are written to `audit_logs` with user, IP and details.

### Database schema (Drizzle, `src/db/schema.ts`)

| Table | Contents |
| --- | --- |
| `users` | Staff accounts with `admin` / `editor` roles |
| `sessions` | Server-side sessions (hashed tokens, expiry) |
| `password_reset_tokens` | Single-use reset tokens |
| `properties` | Rental listings — monthly rent, availability (draft/published/let/withdrawn), address, EPC, features, tenancy info |
| `property_images` | Ordered gallery images with a `is_main` flag |
| `packages` | Landlord packages — pricing, VAT note, included/excluded lists, comparison matrix |
| `enquiries` | Contact / landlord / viewing / tenant enquiries with status workflow |
| `articles` | News articles with slug, category, publish status |
| `settings` | Singleton agency settings (contact details, hours, service areas, accreditations) |
| `audit_logs` | Administrative audit trail |

Indexes cover availability, listing status, postcode, price, bedrooms, enquiry status/type and article status/date.

## 3. Setup (development)

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
#    then edit .env: DATABASE_URL, AUTH_SECRET, NEXT_PUBLIC_SITE_URL

# 3. Create the database (if it does not exist)
psql postgresql://postgres:postgres@127.0.0.1:5432/postgres \
  -c "CREATE DATABASE app_db"

# 4. Apply the schema
#    Fresh database — apply the generated migration files:
npx drizzle-kit migrate
#    (or, to sync the schema directly without migration files: npx drizzle-kit push)

# 5. Load demonstration data (staff accounts, packages, properties, articles)
node scripts/seed.mjs

# 6. Run the dev server
npm run dev
```

SQL migrations live in `./drizzle` (generated with `npx drizzle-kit generate`).
When you change `src/db/schema.ts`, regenerate with `npx drizzle-kit generate --name <change>`
and apply with `npx drizzle-kit migrate` (or `npx drizzle-kit push` in development).

Open http://localhost:3000 — and the admin at http://localhost:3000/admin/login.

## 4. Administrator onboarding guide

1. **Sign in** at `/admin/login` with `admin@betaplanner.co.uk` / `Admin1234!`
   (change this immediately — see "Security checklist" below).
2. **Update agency settings** (`/admin/settings`, admin role only): real telephone
   number, email, office address, opening hours, service areas and — importantly —
   only publish accreditation claims once they are confirmed (Client Money
   Protection scheme, redress scheme membership, ICO registration).
3. **Edit landlord packages** (`/admin/packages`): replace the indicative example
   pricing with your confirmed fees. Prices appear publicly on `/landlords` and `/`.
4. **Manage properties** (`/admin/properties`): create listings, upload photographs
   (JPG/PNG/WebP, max 5 MB each), set the main image, reorder the gallery, and mark
   availability (draft → published → let/withdrawn). Only `published` listings
   appear on the public site; drafts can be previewed via the Preview button.
5. **Handle enquiries** (`/admin/enquiries`): filter by status/type, read full
   submissions, update status (`new → in_progress → responded → closed`).
   Configure `RESEND_API_KEY` to receive email notifications.
6. **Publish news** (`/admin/articles`): write in plain text — separate paragraphs
   with a blank line, start a line with `## ` for a subheading and `- ` for bullets.
   Save as draft, use Preview, then publish.
7. **Review the audit log** (`/admin/audit`, admin only) to see who changed what.
8. **Roles:** `admin` can do everything including settings and the audit log;
   `editor` can manage properties, packages, enquiries and articles but not settings.

## 5. Deployment (production)

1. Provision PostgreSQL (e.g. Neon, Supabase, RDS) and set `DATABASE_URL`.
2. Apply the database schema: on a fresh database run `npx drizzle-kit migrate`
   (migration files in `./drizzle`); on an existing database run `npx drizzle-kit push`.
3. Set environment variables: `DATABASE_URL`, `AUTH_SECRET` (long random string),
   `NEXT_PUBLIC_SITE_URL` (your real domain), and optionally `RESEND_API_KEY` /
   `EMAIL_FROM`.
4. Build and start:

```bash
npm run build
npm run start
```

5. Serve the app behind HTTPS (Vercel, or any Node host). Ensure the `uploads/`
   directory is writable and persistent (volume/disk) — or move image storage to
   S3/Supabase Storage.

## 6. Security & compliance checklist before going live

- [ ] Change the demo staff passwords; remove demo users if not needed.
- [ ] Set a strong `AUTH_SECRET` (32+ random bytes).
- [ ] Replace all placeholder contact details and the fictional `020 7946 …` number.
- [ ] Confirm and publish real accreditation claims only (CMP scheme, redress
      scheme, ICO registration). Do not invent certifications.
- [ ] Confirm landlord pricing and VAT treatment with your accountant/adviser.
- [ ] Review the privacy notice (retention periods, ICO number) with your adviser.
- [ ] Configure `RESEND_API_KEY` so enquiry notifications are actually delivered.
- [ ] Verify `/admin` is not linked publicly and robots.txt disallows it (already set).
- [ ] Run a Lighthouse audit (accessibility/performance/SEO) and fix regressions.
- [ ] Test enquiry forms, property search, and the admin flows on mobile and tablet.

## 7. Testing

Two automated suites drive the real HTTP server and assert on database state
(they extract React server-action IDs from rendered forms and post them the
way a browser does — multipart + `Origin` header):

```bash
# 1. Start the production server
npm run build && npm run start

# 2. Create a valid admin session for the tests
node scripts/make-session.mjs > /tmp/bp_cookie.txt   # writes the cookie value

# 3. Run the suites
python3 scripts/e2e-test.py        http://localhost:3000   # 23 checks: CRUD, publish, enquiries, spam, auth
python3 scripts/security-test.py   http://localhost:3000   # 54 checks: access control, uploads, validation, confirmations
```

`scripts/e2e-test.py` covers: property create → draft privacy → validation
rejection → publish → public visibility → edit → article create/publish →
public contact form → honeypot discard → unauthenticated rejection → delete →
audit logging.

`scripts/security-test.py` covers: unauthenticated/tampered-session rejection
on every admin page and action; file-upload restrictions (real magic-byte
content sniffing, spoofed MIME rejection, 5 MB per-file limit, unauthenticated
upload rejection); image management (set-main, reorder, delete); path-traversal
protection on `/api/uploads`; validation and error states (bad postcode,
duplicate reference, short article body, wrong password); and
destructive-action confirmations (JS `window.confirm` wired in the client
bundle, server action still enforced without JS).

`scripts/make-session.mjs` is a **test-only** helper that writes a session row
directly to the database — never expose it in production.

## 8. Feature status

**Complete:** the four main public pages (Home, Landlords, Properties, Contact Us)
plus DB-driven News pages (not in the main navigation), property search/filters/pagination/sorting,
property detail pages with gallery and viewing enquiries, landlord packages with
comparison table and enquiry form, contact form with categories, news index and
article pages, legal pages, cookie consent, SEO (metadata, sitemap, robots,
JSON-LD, Open Graph), secure admin dashboard with RBAC, image management, enquiry
workflow, audit logging, password reset, seed data.

**Known limitations / incomplete integrations:**
- Email delivery is not configured in this environment (`RESEND_API_KEY` unset):
  enquiry notifications are logged server-side and enquiries are still stored
  securely; the UI only claims email delivery when the provider confirms it.
- Uploaded images are stored on the local filesystem (`uploads/`) and served via
  `/api/uploads/...` with folder/filename validation and magic-byte content
  checks on upload — swap for S3/Supabase Storage for production.
- Server-action body limit is raised to 64 MB (`next.config.ts`) to allow
  multi-image uploads; each file is still capped at 5 MB by the action.
- Authorisation is enforced server-side on every admin page, layout and server
  action (`requireUser` / `requireAdmin`), plus signed httpOnly session cookies,
  hashed session tokens at rest, and single-use password-reset tokens.
- Analytics are not installed (only add with consent and disclosure).
- Next.js streams page-level `notFound()` responses with a 200 status under the
  public layout in this version; unpublished/draft records still render the
  404 page and never expose data. Unmatched URLs return a true 404.

**Deliberately not included:** online payments, tenant portals, client-side
analytics (only add with consent and disclosure), SMS notifications. Email delivery
is wired through a provider-agnostic helper — add your provider of choice in
`src/lib/email.ts`.
