import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { hashPassword, validateAdminCredentials } from "../src/lib/auth-validation.js";

if (existsSync(".env")) process.loadEnvFile(".env");
const value = process.env.DATABASE_URL || "";
if (!value || /<|>|YOUR_PASSWORD|CHANGE_ME/.test(value)) {
    console.error("Set DATABASE_URL with the database password in .env first.");
    process.exit(1);
}
let credentials;
try {
    credentials = validateAdminCredentials({ username: process.env.ADMIN_USERNAME, name: process.env.ADMIN_NAME, email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
} catch {
    console.error("Set ADMIN_USERNAME (3-32 characters), ADMIN_NAME (2-60 characters) and ADMIN_PASSWORD (4-128 characters) in .env. ADMIN_EMAIL is optional.");
    process.exit(1);
}
const client = new pg.Client({ connectionString: value, connectionTimeoutMillis: 10000 });
try {
    await client.connect();
    const result = await client.query(
        `INSERT INTO eip.users (id, name, email, password_hash, username, role, status, approved_at)
         VALUES ($1, $2, $3, $4, $5, 'admin', 'active', now())
         ON CONFLICT DO NOTHING RETURNING id`,
        [randomUUID(), credentials.name, credentials.email, await hashPassword(credentials.password), credentials.username],
    );
    if (result.rows.length) console.log("Administrator account created.");
    else {
        console.error("That email or username already exists. No password, name, username or role was changed. Review the existing account.");
        process.exitCode = 1;
    }
} catch (error) {
    console.error("Administrator creation failed:", error.code || "UNKNOWN");
    process.exitCode = 1;
} finally {
    await client.end();
}
