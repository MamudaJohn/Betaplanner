/**
 * Betaplanner — demonstration data seeder.
 *
 * Populates the database with clearly-marked example content:
 * agency settings, two staff accounts, three landlord packages,
 * eight London properties (with the photography in /public/images/seed),
 * five news articles and two sample enquiries.
 *
 * Usage:  node scripts/seed.mjs
 *
 * Demo staff sign-in (change immediately in production):
 *   admin@betaplanner.co.uk  /  Admin1234!   (admin)
 *   editor@betaplanner.co.uk /  Editor1234!  (editor)
 */
import "dotenv/config";
import pg from "pg";
import bcrypt from "bcryptjs";

const { Client } = pg;

const DATABASE_URL =
  process.env.DATABASE_URL || "postgresql://postgres:postgres@127.0.0.1:5432/app_db";

const client = new Client({ connectionString: DATABASE_URL });

const now = new Date();
const daysAgo = (n) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000);

async function main() {
  await client.connect();
  console.log("Seeding Betaplanner demonstration data…");

  // Idempotent: clear existing rows (order respects foreign keys).
  await client.query(`TRUNCATE TABLE audit_logs, enquiries, articles, property_images, properties, packages, password_reset_tokens, sessions, users, settings RESTART IDENTITY CASCADE`);

  // ---------------------------------------------------------------- settings
  await client.query(
    `INSERT INTO settings (id, agency_name, tagline, phone, email, address_line_1, address_line_2, city, postcode, latitude, longitude, opening_hours, service_areas, accreditations, accent_color, logo_url, updated_at)
     VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
    [
      "Betaplanner",
      "Premium lettings and property management across London",
      "020 7946 0958", // Ofcom reserved fictional number — replace with the real one
      "hello@betaplanner.co.uk", // placeholder — replace with the real address
      "128 Kingsland Road",
      "",
      "London",
      "E2 8AA",
      51.527,
      -0.077,
      JSON.stringify({
        "Monday – Friday": "9:00 – 18:00",
        Saturday: "10:00 – 16:00",
        Sunday: "Closed",
      }),
      JSON.stringify([
        "Shoreditch",
        "Islington",
        "Canary Wharf",
        "Chiswick",
        "Walthamstow",
        "Brixton",
        "Battersea",
        "Clerkenwell",
      ]),
      JSON.stringify([
        "Client Money Protection: [confirm scheme before publishing]",
        "Redress scheme: [confirm membership — e.g. The Property Ombudsman or Property Redress Scheme]",
        "ICO registration: [confirm]",
      ]),
      "#b08d57",
      null,
      now,
    ],
  );

  // ------------------------------------------------------------------- users
  const adminHash = await bcrypt.hash("Admin1234!", 12);
  const editorHash = await bcrypt.hash("Editor1234!", 12);
  const adminRes = await client.query(
    `INSERT INTO users (email, password_hash, name, role, created_at, updated_at)
     VALUES ($1, $2, $3, 'admin', $4, $4) RETURNING id`,
    ["admin@betaplanner.co.uk", adminHash, "Agency Admin", now],
  );
  const editorRes = await client.query(
    `INSERT INTO users (email, password_hash, name, role, created_at, updated_at)
     VALUES ($1, $2, $3, 'editor', $4, $4) RETURNING id`,
    ["editor@betaplanner.co.uk", editorHash, "Content Editor", now],
  );
  const adminId = adminRes.rows[0].id;
  const editorId = editorRes.rows[0].id;

  // ---------------------------------------------------------------- packages
  const pkgDefs = [
    {
      name: "Tenant Find Only",
      slug: "tenant-find-only",
      tagline: "We find you a fully referenced tenant — you take it from there.",
      description:
        "Our Tenant Find Only service covers everything required to market your property, find the right tenant and set up the tenancy — then hands the running of it back to you. It's the right choice if you're comfortable managing the tenancy yourself once your tenant is in place. A one-off fee of three weeks' rent, plus VAT.",
      priceType: "fixed_once",
      priceValue: 3,
      priceValueMax: null,
      priceSuffix: "weeks of rent",
      vatNote: "One-off fee, plus VAT at the prevailing rate",
      included: [
        "Market appraisal & pricing advice",
        "Professional photography & floorplans",
        "Advertising on Rightmove, Zoopla & our website",
        "Accompanied viewings, 7 days a week",
        "Full applicant referencing",
        "Right to Rent checks",
        "Tenancy agreement preparation",
        "Deposit registration & prescribed information",
      ],
      excluded: [
        "Rent collection",
        "Property inspections",
        "Maintenance coordination",
        "Compliance renewals after move-in",
      ],
      matrix: {
        "Market appraisal & pricing advice": true,
        "Professional photography & floorplans": true,
        "Advertising on Rightmove, Zoopla & our website": true,
        "Accompanied viewings, 7 days a week": true,
        "Full referencing & Right to Rent checks": true,
        "Tenancy agreement & deposit registration": true,
        "Rent collection & monthly statements": false,
        "Arrears follow-up & rent chasing": false,
        "Quarterly inspections with photo reports": false,
        "24/7 maintenance coordination": false,
        "Compliance administration & renewals": false,
        "Check-out & deposit negotiation": false,
      },
      sortOrder: 1,
    },
    {
      name: "Rent Collection",
      slug: "rent-collection",
      tagline: "Everything in Tenant Find Only, plus we collect and chase the rent.",
      description:
        "Rent Collection includes our full letting service, then continues with professional rent collection for the duration of the tenancy. We monitor payments, follow up arrears promptly and pay you promptly, with a clear monthly statement. Priced at 8–10% of rent collected, plus VAT, depending on the property.",
      priceType: "percentage",
      priceValue: 8,
      priceValueMax: 10,
      priceSuffix: "of rent collected",
      vatNote: "Ongoing fee, plus VAT at the prevailing rate",
      included: [
        "Everything in Tenant Find Only",
        "Rent collection & payment to you",
        "Payment monitoring & arrears follow-up",
        "Monthly landlord statement",
        "Liaison with the tenant on rent matters",
      ],
      excluded: [
        "Property inspections",
        "Maintenance coordination",
        "Compliance renewals (EPC, gas, EICR)",
        "Check-out & deposit negotiation",
      ],
      matrix: {
        "Market appraisal & pricing advice": true,
        "Professional photography & floorplans": true,
        "Advertising on Rightmove, Zoopla & our website": true,
        "Accompanied viewings, 7 days a week": true,
        "Full referencing & Right to Rent checks": true,
        "Tenancy agreement & deposit registration": true,
        "Rent collection & monthly statements": true,
        "Arrears follow-up & rent chasing": true,
        "Quarterly inspections with photo reports": false,
        "24/7 maintenance coordination": false,
        "Compliance administration & renewals": false,
        "Check-out & deposit negotiation": false,
      },
      sortOrder: 2,
    },
    {
      name: "Full Property Management",
      slug: "full-management",
      tagline: "Hand everything to us — from marketing to the day-to-day running.",
      description:
        "Our Full Property Management service is our most complete offering. We handle the letting in full, then manage the tenancy end to end: rent collection, inspections, maintenance coordination and compliance administration — with clear reporting throughout. Priced at 10% of rent collected, plus VAT.",
      priceType: "percentage",
      priceValue: 10,
      priceValueMax: null,
      priceSuffix: "of rent collected",
      vatNote: "Ongoing fee, plus VAT at the prevailing rate",
      included: [
        "Everything in Rent Collection",
        "24/7 maintenance coordination",
        "Quarterly inspections with photo reports",
        "Rent arrears management",
        "Compliance administration (gas, EICR, EPC, Legionella)",
        "Annual rent review",
        "Check-in / check-out & deposit negotiation",
      ],
      excluded: [
        "Major works & capital expenditure (quoted separately)",
        "Legal fees for possession proceedings (quoted separately)",
      ],
      matrix: {
        "Market appraisal & pricing advice": true,
        "Professional photography & floorplans": true,
        "Advertising on Rightmove, Zoopla & our website": true,
        "Accompanied viewings, 7 days a week": true,
        "Full referencing & Right to Rent checks": true,
        "Tenancy agreement & deposit registration": true,
        "Rent collection & monthly statements": true,
        "Arrears follow-up & rent chasing": true,
        "Quarterly inspections with photo reports": true,
        "24/7 maintenance coordination": true,
        "Compliance administration & renewals": true,
        "Check-out & deposit negotiation": true,
      },
      sortOrder: 3,
    },
  ];

  for (const p of pkgDefs) {
    await client.query(
      `INSERT INTO packages (name, slug, tagline, description, price_type, price_value, price_value_max, price_suffix, vat_note, included, excluded, comparison_matrix, is_active, sort_order, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,true,$13,$14,$14)`,
      [
        p.name,
        p.slug,
        p.tagline,
        p.description,
        p.priceType,
        p.priceValue,
        p.priceValueMax,
        p.priceSuffix,
        p.vatNote,
        JSON.stringify(p.included),
        JSON.stringify(p.excluded),
        JSON.stringify(p.matrix),
        p.sortOrder,
        now,
      ],
    );
  }

  // -------------------------------------------------------------- properties
  const tenantFeesInfo =
    "Tenant fees: in line with the Tenant Fees Act 2019, tenants may only be charged rent, a refundable tenancy deposit (capped at five weeks' rent), a refundable holding deposit (capped at one week's rent), and payments for utilities, communication services, council tax and early termination at the tenant's request.";

  const tenancyInfo =
    "Tenancy: 12-month assured shorthold tenancy is standard, with a six-month break clause. Deposit: five weeks' rent, registered with a government-approved tenancy deposit scheme within 30 days. Right to Rent checks completed before move-in.";

  const propertyDefs = [
    {
      reference: "BP24001",
      slug: "two-bedroom-flat-hoxton-square-e2",
      title: "Stylish Two-Bedroom Flat in Shoreditch",
      description:
        "A bright, carefully presented two-bedroom apartment on the third floor of a converted warehouse, a short walk from Hoxton Square and the Overground.\n\nThe living room is double-aspect with original Crittall-style windows, and the kitchen has been fitted to a high standard with washer/dryer, dishwasher and gas hob. Both bedrooms are double-sized, and the bathroom has a bath with overhead shower.\n\nThe property is offered unfurnished and is available from February. Council tax band D; EPC rating C.",
      listingStatus: "rent",
      propertyType: "Flat",
      bedrooms: 2,
      bathrooms: 1,
      receptions: 1,
      price: 2650,
      priceQualifier: "pcm",
      addressLine1: "Flat 4, 12 Hoxton Square",
      addressLine2: "Shoreditch",
      city: "London",
      postcode: "EC2A 3PT",
      latitude: 51.5255,
      longitude: -0.082,
      availability: "published",
      featured: true,
      floorAreaSqFt: 764,
      councilTaxBand: "D",
      epcRating: "C",
      tenure: null,
      keyFeatures: [
        "Third-floor warehouse conversion",
        "Double-aspect living room",
        "Fitted kitchen with washer/dryer",
        "Two double bedrooms",
        "Walk to Hoxton Overground",
        "Available from February",
      ],
      tenancyInfo,
      feesInfo: tenantFeesInfo,
      publishedAt: daysAgo(9),
      images: [
        { url: "/images/seed/p1a.jpg", alt: "Living room at the Shoreditch flat", isMain: true },
        { url: "/images/seed/p1b.jpg", alt: "Principal bedroom at the Shoreditch flat", isMain: false },
        { url: "/images/seed/p1c.jpg", alt: "Kitchen at the Shoreditch flat", isMain: false },
      ],
    },
    {
      reference: "BP24002",
      slug: "victorian-terraced-house-walthamstow-e17",
      title: "Victorian Terraced House in Walthamstow",
      description:
        "A well-maintained Victorian terrace on a quiet residential street in Walthamstow Village, minutes from the green space at Walthamstow Wetlands.\n\nThe house has a double reception room with original fireplaces, a modern kitchen-diner opening onto a paved garden, and three good-sized bedrooms on the first floor. The bathroom is on the ground floor with a separate WC.\n\nOffered unfurnished. Pets considered. EPC rating D; council tax band E.",
      listingStatus: "rent",
      propertyType: "Terraced House",
      bedrooms: 3,
      bathrooms: 1,
      receptions: 2,
      price: 2400,
      priceQualifier: "pcm",
      addressLine1: "48 St. James Street",
      addressLine2: "Walthamstow Village",
      city: "London",
      postcode: "E17 9QD",
      latitude: 51.5875,
      longitude: -0.018,
      availability: "published",
      featured: true,
      floorAreaSqFt: 1012,
      councilTaxBand: "E",
      epcRating: "D",
      tenure: null,
      keyFeatures: [
        "Victorian terrace with original fireplaces",
        "Kitchen-diner onto paved garden",
        "Three double bedrooms",
        "Near Walthamstow Wetlands",
        "Pets considered",
      ],
      tenancyInfo,
      feesInfo: tenantFeesInfo,
      publishedAt: daysAgo(14),
      images: [
        { url: "/images/seed/p2a.jpg", alt: "Front of the Walthamstow terraced house", isMain: true },
        { url: "/images/seed/p2b.jpg", alt: "Bedroom at the Walthamstow house", isMain: false },
        { url: "/images/seed/p2c.jpg", alt: "Living room at the Walthamstow house", isMain: false },
      ],
    },
    {
      reference: "BP24003",
      slug: "warehouse-apartment-clerkenwell-ec1",
      title: "Warehouse-Style Apartment in Clerkenwell",
      description:
        "A characterful one-bedroom apartment in a secure courtyard building, moments from Exmouth Market and Farringdon station.\n\nThe accommodation comprises a large open-plan living/kitchen area with exposed brickwork and tall ceilings, a double bedroom with fitted wardrobes, and a modern shower room. There's a residents' courtyard and secure bike storage.\n\nAvailable immediately. EPC rating B; council tax band D.",
      listingStatus: "rent",
      propertyType: "Flat",
      bedrooms: 1,
      bathrooms: 1,
      receptions: 1,
      price: 2150,
      priceQualifier: "pcm",
      addressLine1: "Flat 7, 31 Albemarle Way",
      addressLine2: "Clerkenwell",
      city: "London",
      postcode: "EC1V 4JB",
      latitude: 51.5235,
      longitude: -0.1085,
      availability: "published",
      featured: true,
      floorAreaSqFt: 542,
      councilTaxBand: "D",
      epcRating: "B",
      tenure: null,
      keyFeatures: [
        "Exposed brickwork & tall ceilings",
        "Secure courtyard building",
        "Fitted wardrobes in bedroom",
        "Secure bike storage",
        "Moments from Exmouth Market",
      ],
      tenancyInfo,
      feesInfo: tenantFeesInfo,
      publishedAt: daysAgo(4),
      images: [
        { url: "/images/seed/p3a.jpg", alt: "Living area of the Clerkenwell apartment", isMain: true },
        { url: "/images/seed/p3b.jpg", alt: "Bedroom of the Clerkenwell apartment", isMain: false },
      ],
    },
    {
      reference: "BP24004",
      slug: "family-home-ravensbourne-park-w4",
      title: "Four-Bedroom Family Home in Chiswick",
      description:
        "A handsome semi-detached Victorian family home on a leafy residential road, a short walk from Chiswick Park tube station and the riverside at Strand on the Green.\n\nThe house offers a double reception room, a separate dining room, a fitted family kitchen and a private west-facing garden with a patio. Upstairs there are four bedrooms — three double and one single — and two modern bathrooms.\n\nOffered unfurnished on a 12-month AST. EPC rating C; council tax band F.",
      listingStatus: "rent",
      propertyType: "Semi-Detached House",
      bedrooms: 4,
      bathrooms: 2,
      receptions: 2,
      price: 4250,
      priceQualifier: "pcm",
      addressLine1: "22 Ravensbourne Park Road",
      addressLine2: "Chiswick",
      city: "London",
      postcode: "W4 2RE",
      latitude: 51.482,
      longitude: -0.252,
      availability: "published",
      featured: true,
      floorAreaSqFt: 1680,
      councilTaxBand: "F",
      epcRating: "C",
      tenure: null,
      keyFeatures: [
        "Semi-detached Victorian villa",
        "Double reception & separate dining room",
        "West-facing garden with patio",
        "Four bedrooms & two bathrooms",
        "Offered unfurnished on 12-month AST",
      ],
      tenancyInfo,
      feesInfo: tenantFeesInfo,
      publishedAt: daysAgo(6),
      images: [
        { url: "/images/seed/p4a.jpg", alt: "Street view of the Chiswick family home", isMain: true },
        { url: "/images/seed/p4b.jpg", alt: "Living room of the Chiswick family home", isMain: false },
        { url: "/images/seed/p4c.jpg", alt: "Bedroom of the Chiswick family home", isMain: false },
      ],
    },
    {
      reference: "BP24005",
      slug: "studio-canary-wharf-e14",
      title: "Modern Studio Apartment in Canary Wharf",
      description:
        "A smart studio apartment in a concierge-served building overlooking the water at Harbour Exchange, with the Jubilee line at Canada Water and the Elizabeth line at Canary Wharf close by.\n\nThe apartment has a studio living area with a separate sleeping area, a fitted kitchen with washer/dryer, and a modern shower room. The building has a residents' gym and 24-hour concierge.\n\nIdeal as a pied-à-terre or for a professional couple. EPC rating B; council tax band C.",
      listingStatus: "rent",
      propertyType: "Studio",
      bedrooms: 1,
      bathrooms: 1,
      receptions: 1,
      price: 1750,
      priceQualifier: "pcm",
      addressLine1: "Apartment 1104, 8 Harbour Exchange Square",
      addressLine2: "Canary Wharf",
      city: "London",
      postcode: "E14 9GE",
      latitude: 51.5054,
      longitude: -0.0235,
      availability: "published",
      featured: false,
      floorAreaSqFt: 388,
      councilTaxBand: "C",
      epcRating: "B",
      tenure: null,
      keyFeatures: [
        "24-hour concierge & residents' gym",
        "Waterfront location",
        "Fitted kitchen with washer/dryer",
        "Elizabeth line & Jubilee line nearby",
      ],
      tenancyInfo,
      feesInfo: tenantFeesInfo,
      publishedAt: daysAgo(2),
      images: [
        { url: "/images/seed/p5a.jpg", alt: "Living area of the Canary Wharf studio", isMain: true },
        { url: "/images/seed/p5b.jpg", alt: "Sleeping area of the Canary Wharf studio", isMain: false },
      ],
    },
    {
      reference: "BP24006",
      slug: "period-conversion-highbury-n5",
      title: "Elegant Period Conversion in Islington",
      description:
        "A well-presented two-bedroom flat on the first floor of a handsome Victorian conversion on Highbury Grove, between Highbury & Islington station and Highbury Fields.\n\nThe flat has a bright front living room with sash windows, a separate kitchen, two double bedrooms and a modern bathroom. It benefits from original period details, high ceilings and access to well-kept communal gardens.\n\nAvailable from next month on a 12-month AST. EPC rating D; council tax band E.",
      listingStatus: "rent",
      propertyType: "Flat",
      bedrooms: 2,
      bathrooms: 1,
      receptions: 1,
      price: 2950,
      priceQualifier: "pcm",
      addressLine1: "Flat 2, 55 Highbury Grove",
      addressLine2: "Highbury",
      city: "London",
      postcode: "N5 2ED",
      latitude: 51.548,
      longitude: -0.102,
      availability: "published",
      featured: false,
      floorAreaSqFt: 753,
      councilTaxBand: "E",
      epcRating: "D",
      tenure: null,
      keyFeatures: [
        "First-floor Victorian conversion",
        "Sash windows & period details",
        "Communal gardens access",
        "Near Highbury & Islington station",
        "Available on 12-month AST",
      ],
      tenancyInfo,
      feesInfo: tenantFeesInfo,
      publishedAt: daysAgo(11),
      images: [
        { url: "/images/seed/p6a.jpg", alt: "Front of the Islington period building", isMain: true },
        { url: "/images/seed/p6b.jpg", alt: "Living room of the Islington flat", isMain: false },
      ],
    },
    {
      reference: "BP24007",
      slug: "maisonette-effra-road-brixton-sw2",
      title: "Three-Bedroom Maisonette in Brixton",
      description:
        "A three-bedroom maisonette with its own front door and a small private garden, on a residential street between Brixton Village and Brockwell Park.\n\nThe property has a kitchen-diner, a double reception room, three bedrooms (two double, one single) and a bathroom with an electric shower over the bath. Gas central heating throughout.\n\nThis property has recently let — further similar homes are available on request. EPC rating C; council tax band D.",
      listingStatus: "rent",
      propertyType: "Maisonette",
      bedrooms: 3,
      bathrooms: 1,
      receptions: 1,
      price: 2300,
      priceQualifier: "pcm",
      addressLine1: "87 Effra Road",
      addressLine2: "Brixton",
      city: "London",
      postcode: "SW2 1BX",
      latitude: 51.461,
      longitude: -0.117,
      availability: "let",
      featured: false,
      floorAreaSqFt: 904,
      councilTaxBand: "D",
      epcRating: "C",
      tenure: null,
      keyFeatures: [
        "Own front door & private garden",
        "Kitchen-diner",
        "Two double bedrooms, one single",
        "Gas central heating",
        "Near Brixton Village & Brockwell Park",
      ],
      tenancyInfo,
      feesInfo: tenantFeesInfo,
      publishedAt: daysAgo(21),
      images: [
        { url: "/images/seed/p7a.jpg", alt: "Front of the Brixton maisonette", isMain: true },
        { url: "/images/seed/p7b.jpg", alt: "Bedroom of the Brixton maisonette", isMain: false },
      ],
    },
    {
      reference: "BP24008",
      slug: "penthouse-battersea-sw8",
      title: "Penthouse with Roof Terrace in Battersea",
      description:
        "A rarely available two-bedroom penthouse on the top floor of a warehouse conversion by the river at Battersea, with a private roof terrace and views towards the city.\n\nThe accommodation includes a double reception room with full-height windows, a fitted kitchen, two double bedrooms (one en suite) and a family bathroom. The roof terrace is laid to decking with space for dining.\n\nAvailable from March — register for early access. EPC rating B; council tax band E. (Demonstration listing — not yet published.)",
      listingStatus: "rent",
      propertyType: "Penthouse",
      bedrooms: 2,
      bathrooms: 2,
      receptions: 1,
      price: 3400,
      priceQualifier: "pcm",
      addressLine1: "Penthouse 9, 2C Nine Elms Lane",
      addressLine2: "Battersea",
      city: "London",
      postcode: "SW11 7BB",
      latitude: 51.473,
      longitude: -0.156,
      availability: "draft",
      featured: false,
      floorAreaSqFt: 1102,
      councilTaxBand: "E",
      epcRating: "B",
      tenure: null,
      keyFeatures: [
        "Top-floor penthouse with private roof terrace",
        "River & city views",
        "En suite to principal bedroom",
        "Available from March",
      ],
      tenancyInfo,
      feesInfo: tenantFeesInfo,
      publishedAt: null,
      images: [
        { url: "/images/seed/p8a.jpg", alt: "Front of the Battersea penthouse building", isMain: true },
        { url: "/images/seed/p8b.jpg", alt: "Living room of the Battersea penthouse", isMain: false },
      ],
    },
  ];

  for (const p of propertyDefs) {
    const res = await client.query(
      `INSERT INTO properties (reference, slug, title, description, listing_status, property_type, bedrooms, bathrooms, receptions, price, price_qualifier, address_line_1, address_line_2, city, postcode, latitude, longitude, availability, featured, floor_area_sqft, council_tax_band, epc_rating, tenure, key_features, fees_info, tenancy_info, published_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$28)
       RETURNING id`,
      [
        p.reference,
        p.slug,
        p.title,
        p.description,
        p.listingStatus,
        p.propertyType,
        p.bedrooms,
        p.bathrooms,
        p.receptions,
        p.price,
        p.priceQualifier,
        p.addressLine1,
        p.addressLine2,
        p.city,
        p.postcode,
        p.latitude,
        p.longitude,
        p.availability,
        p.featured,
        p.floorAreaSqFt,
        p.councilTaxBand,
        p.epcRating,
        p.tenure,
        JSON.stringify(p.keyFeatures),
        p.feesInfo,
        p.tenancyInfo,
        p.publishedAt,
        now,
      ],
    );
    const propertyId = res.rows[0].id;
    for (let i = 0; i < p.images.length; i++) {
      const img = p.images[i];
      await client.query(
        `INSERT INTO property_images (property_id, url, alt_text, sort_order, is_main, created_at)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [propertyId, img.url, img.alt, i, img.isMain, now],
      );
    }
  }

  // ---------------------------------------------------------------- articles
  const articleDefs = [
    {
      slug: "london-rental-market-update-autumn",
      title: "London rental market update: what autumn means for landlords",
      excerpt:
        "Asking rents across the capital have stabilised after a strong summer. We look at what the latest figures mean for landlords considering a new tenancy.",
      category: "Market Updates",
      featuredImage: "/images/news1.jpg",
      status: "published",
      publishedAt: daysAgo(12),
      body: `After a busy summer lettings season, the London rental market has settled into a steadier rhythm. Demand remains strong in well-connected inner zones, while tenants are taking slightly longer to commit as the cost of living shapes their budgets.

## What the numbers show

- Well-priced properties in zones 1–2 are still letting within a few weeks of launch.
- The premium for energy-efficient homes (EPC C and above) continues to widen.
- Professional tenants are staying longer, which is good news for void periods.

## What this means for landlords

Pricing accurately at the outset remains the single biggest factor in how quickly a property lets. Overpricing by even a few percent can add weeks to a void — and a week's lost rent is rarely recovered later.

- Consider the EPC rating of your property before setting the asking rent.
- Be flexible on tenancy length where it suits a good applicant.
- If your home is approaching a compliance deadline (gas, EICR, EPC), book it early.

If you're unsure how your property sits in today's market, our team offers free, no-obligation rental appraisals across London.`,
    },
    {
      slug: "tenant-fees-act-landlord-guide",
      title: "A landlord's guide to the Tenant Fees Act 2019",
      excerpt:
        "Most fees charged to tenants have been banned in England since 2019. Here's what landlords and tenants can — and can't — be charged.",
      category: "Landlord Guidance",
      featuredImage: "/images/news2.jpg",
      status: "published",
      publishedAt: daysAgo(19),
      body: `The Tenant Fees Act 2019 changed what landlords and letting agents can charge tenants in England. If you let property, it's essential to be clear about which payments are permitted.

## Permitted payments

- Rent.
- A refundable tenancy deposit, capped at five weeks' rent (six weeks where the annual rent exceeds £50,000).
- A refundable holding deposit, capped at one week's rent.
- Payments for utilities, communication services and council tax, where these are included in the tenancy.
- A fee for early termination of the tenancy, at the tenant's request.
- Default fees for late rent or lost keys, limited to the landlord's actual loss.

## Banned payments

Anything not on the permitted list is banned — including administration fees, reference fees, inventory fees and renewal fees charged to the tenant.

## Deposits must be protected

A tenancy deposit must be registered with a government-approved tenancy deposit scheme within 30 days of receipt, and the prescribed information must be served to the tenant. Failure to do so can invalidate a Section 21 notice and expose the landlord to a penalty of up to three times the deposit.

At Betaplanner, all of our tenancy setups include deposit registration and the prescribed information as standard. If you manage your own tenancies, keep written records of every step.`,
    },
    {
      slug: "epc-rules-landlords-should-know",
      title: "EPC rules every landlord should have on their radar",
      excerpt:
        "An Energy Performance Certificate is required before a property can be marketed — and the rules around ratings continue to tighten.",
      category: "Landlord Guidance",
      featuredImage: "/images/news3.jpg",
      status: "published",
      publishedAt: daysAgo(26),
      body: `Every rented property in England and Wales must have a valid Energy Performance Certificate (EPC) before it can be advertised. The certificate must be provided to prospective tenants free of charge, and the rating must appear in any marketing.

## Current minimum standard

Since 2020, properties let under a new or renewed tenancy must meet a minimum EPC rating of E. It's unlawful to let a property rated F or G under a new tenancy, subject to a valid exemption.

## What's changing

Government proposals have signalled a move towards higher minimum standards for the private rented sector over the coming years. Landlords with lower-rated properties should plan improvements ahead of deadlines rather than reacting to them.

- Loft and cavity wall insulation are often the most cost-effective upgrades.
- Boiler upgrades and heating controls can lift a rating quickly.
- Double glazing helps, but fabric improvements usually matter more.

## Practical next steps

- Check your current EPC date — certificates are valid for ten years.
- Book a new assessment before marketing if yours has lapsed.
- Keep a copy with your compliance documents and serve it with the tenancy paperwork.

Our management team tracks EPC renewals for fully managed properties and flags improvements ahead of time.`,
    },
    {
      slug: "five-checks-before-offering-leasehold-flat",
      title: "Five things to check before offering on a leasehold flat",
      excerpt:
        "Leasehold flats can be great homes — but the lease terms matter. Five checks worth making before you commit.",
      category: "Tips & Advice",
      featuredImage: "/images/news4.jpg",
      status: "published",
      publishedAt: daysAgo(33),
      body: `Buying a leasehold flat is common in London, and it can be an excellent purchase — provided you understand what you're signing up to. The lease is a legal contract, and its terms affect everything from alterations to the cost of living there.

## 1. The remaining lease length

A short lease (under 80 years) can make a flat harder and more expensive to mortgage, and extending it later costs money. Ask how many years remain and whether the seller has started the extension process.

## 2. The service charge

Request the last three years of service charge accounts. Look for a healthy reserve fund, any planned major works, and whether charges have risen sharply. A large Section 20 bill can land on leaseholders with little warning.

## 3. The ground rent

Check the amount and, critically, the review mechanism. Ground rents that double frequently can affect mortgageability and future sale value.

## 4. The managing agent

A well-run building makes a real difference to day-to-day life. Ask how the agent handles repairs and how quickly they respond.

## 5. The lease restrictions

Read the lease for rules on pets, subletting, flooring and alterations. Some leases require consent for simple changes — and consent fees are common.

A good conveyancing solicitor will review all of this with you. Budget for their fees, and don't skip the lease review to save a few hundred pounds.`,
    },
    {
      slug: "why-professional-referencing-matters",
      title: "Why professional referencing matters more than ever",
      excerpt:
        "A thorough, professional reference check is the best protection against arrears. Here's what a proper process looks like.",
      category: "Landlord Guidance",
      featuredImage: "/images/news5.jpg",
      status: "draft",
      publishedAt: null,
      body: `The cheapest referencing option is rarely the cheapest in practice. A tenant who falls into arrears in month two costs far more than a proper reference check — in lost rent, time and stress.

## What a professional check covers

- Credit history and County Court Judgments.
- Employment and income verification (typically three months of payslips or accounts for the self-employed).
- Previous landlord references, including a rent payment history.
- Right to Rent checks, which are a legal requirement for every adult in the property.

## Affordability is the key test

A common rule of thumb is that rent should not exceed around 30–35% of the applicant's gross household income. Where multiple sharers are involved, consider whether the group — not just the lead applicant — can sustain the rent if circumstances change.

## Guarantors

Where income falls short, a UK-based guarantor can strengthen an application. A guarantor should go through the same referencing and affordability checks as the tenant, and the deed of guarantee should be executed before the tenancy starts.

At Betaplanner, referencing and Right to Rent checks are included in every letting — and our team knows what to look for beyond the headline credit score.`,
    },
  ];

  for (const a of articleDefs) {
    await client.query(
      `INSERT INTO articles (slug, title, excerpt, body, category, featured_image, status, published_at, author_id, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10)`,
      [
        a.slug,
        a.title,
        a.excerpt,
        a.body,
        a.category,
        a.featuredImage,
        a.status,
        a.publishedAt,
        a.status === "published" ? editorId : editorId,
        now,
      ],
    );
  }

  // --------------------------------------------------------------- enquiries
  const propRes = await client.query(
    `SELECT id, reference FROM properties WHERE reference = 'BP24001' LIMIT 1`,
  );
  const demoPropertyId = propRes.rows[0]?.id ?? null;
  const demoPropertyRef = propRes.rows[0]?.reference ?? "BP24001";

  await client.query(
    `INSERT INTO enquiries (type, status, name, email, phone, message, property_id, property_reference, postcode, number_of_properties, desired_service, preferred_contact_method, source, email_sent, created_at, updated_at)
     VALUES ('landlord', 'new', 'Sarah Whitfield (demo)', 'sarah.whitfield@example.com', '07700 900123', 'Demonstration enquiry: I own a two-bedroom flat in Shoreditch and would like a quote for Full Property Management.', NULL, NULL, 'E2 8AA', 1, 'full-management', 'email', 'landlords-page', false, $1, $1)`,
    [daysAgo(1)],
  );
  await client.query(
    `INSERT INTO enquiries (type, status, name, email, phone, message, property_id, property_reference, source, email_sent, created_at, updated_at)
     VALUES ('viewing', 'new', 'James Okafor (demo)', 'james.okafor@example.com', '07700 900456', 'Demonstration enquiry: I would like to arrange a viewing for Saturday morning if possible.', $1, $2, 'property-page', false, $3, $3)`,
    [demoPropertyId, demoPropertyRef, daysAgo(2)],
  );

  console.log("Seed complete.");
  console.log("  Staff accounts:");
  console.log("    admin@betaplanner.co.uk  /  Admin1234!   (admin)");
  console.log("    editor@betaplanner.co.uk /  Editor1234!  (editor)");
  console.log("  Content: 3 packages, 8 properties (6 published, 1 let, 1 draft), 5 articles (4 published), 2 demo enquiries.");
  console.log("  All content is demonstration data — replace contact details and pricing in Admin → Settings.");

  await client.end();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
