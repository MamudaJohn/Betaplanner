CREATE TABLE properties (
  id TEXT PRIMARY KEY NOT NULL,
  reference TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  listing_status TEXT NOT NULL CHECK (listing_status IN ('rent', 'sale')),
  property_type TEXT NOT NULL,
  bedrooms INTEGER NOT NULL,
  bathrooms INTEGER NOT NULL DEFAULT 1,
  receptions INTEGER NOT NULL DEFAULT 1,
  price_pence INTEGER NOT NULL CHECK (typeof(price_pence) = 'integer'),
  price_qualifier TEXT NOT NULL DEFAULT '',
  address_line_1 TEXT NOT NULL,
  address_line_2 TEXT,
  city TEXT NOT NULL DEFAULT 'London',
  postcode TEXT NOT NULL,
  latitude REAL,
  longitude REAL,
  availability TEXT NOT NULL DEFAULT 'draft'
    CHECK (availability IN ('draft', 'published', 'let', 'withdrawn')),
  featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  floor_area_sqft INTEGER,
  council_tax_band TEXT,
  epc_rating TEXT,
  tenure TEXT,
  key_features TEXT NOT NULL DEFAULT '[]'
    CHECK (json_valid(key_features) AND json_type(key_features) = 'array'),
  fees_info TEXT,
  tenancy_info TEXT,
  published_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX properties_availability_idx ON properties (availability);
CREATE INDEX properties_listing_status_idx ON properties (listing_status);
CREATE INDEX properties_postcode_idx ON properties (postcode);
CREATE INDEX properties_price_idx ON properties (price_pence);
CREATE INDEX properties_bedrooms_idx ON properties (bedrooms);
CREATE INDEX properties_featured_idx ON properties (featured);
CREATE INDEX properties_published_at_idx ON properties (published_at);

CREATE TABLE property_images (
  id TEXT PRIMARY KEY NOT NULL,
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_main INTEGER NOT NULL DEFAULT 0 CHECK (is_main IN (0, 1)),
  created_at INTEGER NOT NULL
);

CREATE INDEX property_images_property_idx ON property_images (property_id);