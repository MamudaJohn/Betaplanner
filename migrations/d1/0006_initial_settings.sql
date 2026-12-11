INSERT INTO settings (id, agency_name, updated_at)
VALUES (1, 'Betaplanner', unixepoch() * 1000)
ON CONFLICT (id) DO NOTHING;