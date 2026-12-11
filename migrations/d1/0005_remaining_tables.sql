CREATE TABLE packages (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  price_type TEXT NOT NULL DEFAULT 'poa'
    CHECK (price_type IN ('percentage', 'fixed_monthly', 'fixed_once', 'poa')),
  price_hundredths INTEGER
    CHECK (price_hundredths IS NULL OR typeof(price_hundredths) = 'integer'),
  price_max_hundredths INTEGER
    CHECK (price_max_hundredths IS NULL OR typeof(price_max_hundredths) = 'integer'),
  price_suffix TEXT NOT NULL DEFAULT '',
  vat_note TEXT NOT NULL DEFAULT 'Plus VAT at the prevailing rate',
  included TEXT NOT NULL DEFAULT '[]'
    CHECK (json_valid(included) AND json_type(included) = 'array'),
  excluded TEXT NOT NULL DEFAULT '[]'
    CHECK (json_valid(excluded) AND json_type(excluded) = 'array'),
  comparison_matrix TEXT NOT NULL DEFAULT '{}'
    CHECK (json_valid(comparison_matrix) AND json_type(comparison_matrix) = 'object'),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE articles (
  id TEXT PRIMARY KEY NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Property News',
  featured_image TEXT,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published')),
  published_at INTEGER,
  author_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX articles_status_idx ON articles (status);
CREATE INDEX articles_published_idx ON articles (published_at);
CREATE INDEX articles_category_idx ON articles (category);

CREATE TABLE enquiries (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('landlord', 'tenant', 'viewing', 'general')),
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'in_progress', 'responded', 'closed')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  property_id TEXT REFERENCES properties(id) ON DELETE SET NULL,
  property_reference TEXT,
  postcode TEXT,
  number_of_properties INTEGER,
  desired_service TEXT,
  preferred_contact_method TEXT,
  source TEXT NOT NULL DEFAULT 'website',
  ip_address TEXT,
  user_agent TEXT,
  email_sent INTEGER NOT NULL DEFAULT 0 CHECK (email_sent IN (0, 1)),
  responded_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX enquiries_status_idx ON enquiries (status);
CREATE INDEX enquiries_type_idx ON enquiries (type);
CREATE INDEX enquiries_created_idx ON enquiries (created_at);
CREATE INDEX enquiries_email_idx ON enquiries (email);

CREATE TABLE settings (
  id INTEGER PRIMARY KEY NOT NULL,
  agency_name TEXT NOT NULL DEFAULT 'Betaplanner',
  tagline TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address_line_1 TEXT NOT NULL DEFAULT '',
  address_line_2 TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT 'London',
  postcode TEXT NOT NULL DEFAULT '',
  latitude REAL,
  longitude REAL,
  opening_hours TEXT NOT NULL DEFAULT '{}'
    CHECK (json_valid(opening_hours) AND json_type(opening_hours) = 'object'),
  service_areas TEXT NOT NULL DEFAULT '[]'
    CHECK (json_valid(service_areas) AND json_type(service_areas) = 'array'),
  accreditations TEXT NOT NULL DEFAULT '[]'
    CHECK (json_valid(accreditations) AND json_type(accreditations) = 'array'),
  accent_color TEXT NOT NULL DEFAULT '#b08d57',
  logo_url TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  user_email TEXT,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT,
  details TEXT NOT NULL DEFAULT '{}'
    CHECK (json_valid(details) AND json_type(details) = 'object'),
  ip_address TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX audit_logs_created_idx ON audit_logs (created_at);
CREATE INDEX audit_logs_entity_idx ON audit_logs (entity);
CREATE INDEX audit_logs_user_idx ON audit_logs (user_id);
