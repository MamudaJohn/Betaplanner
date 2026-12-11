CREATE TABLE staff_access_next (
  user_id TEXT PRIMARY KEY NOT NULL
    REFERENCES users(id) ON DELETE RESTRICT,
  level TEXT NOT NULL CHECK (level IN (
    'owner', 'admin', 'editor', 'viewer',
    'listing_staff', 'enquiries_staff', 'content_editor'
  )),
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  CHECK (level <> 'owner' OR enabled = 1)
);

INSERT INTO staff_access_next (user_id, level, enabled)
SELECT user_id, level, enabled FROM staff_access;

CREATE TABLE staff_permissions_saved AS
SELECT user_id, permission, allowed FROM staff_permissions;

DROP TABLE staff_permissions;
DROP TABLE staff_access;
ALTER TABLE staff_access_next RENAME TO staff_access;

CREATE UNIQUE INDEX staff_one_owner ON staff_access(level)
WHERE level = 'owner';

CREATE TABLE staff_permissions (
  user_id TEXT NOT NULL REFERENCES staff_access(user_id) ON DELETE CASCADE,
  permission TEXT NOT NULL,
  allowed INTEGER NOT NULL CHECK (allowed IN (0, 1)),
  PRIMARY KEY (user_id, permission)
);

INSERT INTO staff_permissions (user_id, permission, allowed)
SELECT user_id, permission, allowed FROM staff_permissions_saved;

DROP TABLE staff_permissions_saved;