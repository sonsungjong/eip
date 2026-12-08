import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import pg from "pg";

if (existsSync(".env")) process.loadEnvFile(".env");
const value = process.env.DATABASE_URL || "";
if (!value || /<|>|YOUR_PASSWORD|CHANGE_ME/.test(value)) {
    console.error("Set DATABASE_URL with the database password in .env first.");
    process.exit(1);
}
const client = new pg.Client({ connectionString: value, connectionTimeoutMillis: 10000 });
try {
    await client.connect();
    const sql = await readFile(new URL("../database/schema.sql", import.meta.url), "utf8");
    await client.query(sql);
    console.log("Created or verified the eip schema. Existing user records were preserved.");
} catch (error) {
    console.error("Database setup failed:", error.code || "UNKNOWN");
    process.exitCode = 1;
} finally {
    await client.end();
}
