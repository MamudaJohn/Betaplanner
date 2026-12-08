// Creates a valid admin session directly in the database and prints the
// session cookie value, for end-to-end testing of the admin area.
import fs from "node:fs";
import pg from "pg";
import crypto from "node:crypto";

const env = {};
for (const line of fs.readFileSync(".env", "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const databaseUrl = env.DATABASE_URL || process.env.DATABASE_URL;

function getAuthSecret() {
  const fromEnv = (env.AUTH_SECRET || process.env.AUTH_SECRET)?.trim().replace(/^["']|["']$/g, "");
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  if (fs.existsSync(".auth-secret")) {
    const existing = fs.readFileSync(".auth-secret", "utf8").trim().replace(/^["']|["']$/g, "");
    if (existing && existing.length >= 16) return existing;
  }
  return crypto
    .createHmac("sha256", "betaplanner-auth-secret-fallback")
    .update(databaseUrl ?? "betaplanner-production-fallback")
    .digest("hex");
}

const authSecret = getAuthSecret();

const client = new pg.Client({ connectionString: databaseUrl });
await client.connect();
const email = process.argv[2] || "admin@betaplanner.co.uk";
const { rows } = await client.query("SELECT id FROM users WHERE email = $1", [email]);
if (!rows[0]) throw new Error(`user ${email} not found`);
const token = crypto.randomBytes(32).toString("hex");
const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000);
await client.query(
  "INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)",
  [rows[0].id, tokenHash, expiresAt],
);
const payload = `${token}.${expiresAt.getTime()}`;
const sig = crypto.createHmac("sha256", authSecret).update(payload).digest("hex");
console.log(`${payload}.${sig}`);
await client.end();
