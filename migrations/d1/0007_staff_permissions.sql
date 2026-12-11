CREATE TABLE staff_access (
  user_id TEXT PRIMARY KEY NOT NULL
    REFERENCES users(id) ON DELETE RESTRICT,

  level TEXT NOT NULL
    CHECK (
      level IN (
        'owner',
        'admin',
        'editor',
        'viewer'
      )
    ),

  enabled INTEGER NOT NULL DEFAULT 1
    CHECK (enabled IN (0, 1)),

  CHECK (
    level <> 'owner' OR enabled = 1
  )
);

CREATE UNIQUE INDEX staff_one_owner
ON staff_access(level)
WHERE level = 'owner';

CREATE TABLE staff_permissions (
  user_id TEXT NOT NULL
    REFERENCES staff_access(user_id)
    ON DELETE CASCADE,

  permission TEXT NOT NULL,

  allowed INTEGER NOT NULL
    CHECK (allowed IN (0, 1)),

  PRIMARY KEY (user_id, permission)
);