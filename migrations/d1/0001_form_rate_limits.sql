CREATE TABLE form_rate_limits (
  "key" TEXT PRIMARY KEY NOT NULL,
  hits INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX form_rate_limits_expiry_idx
  ON form_rate_limits (expires_at);