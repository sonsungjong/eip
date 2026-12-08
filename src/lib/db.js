import pg from "pg";

const { Pool } = pg;
const globalForDatabase = globalThis;

export function isDatabaseConfigured() {
    const value = process.env.DATABASE_URL || "";
    if (!value || /<|>|YOUR_PASSWORD|CHANGE_ME|비밀번호/.test(value)) return false;
    try {
        const url = new URL(value);
        return ["postgres:", "postgresql:"].includes(url.protocol) && Boolean(url.hostname && url.username && url.password);
    } catch {
        return false;
    }
}

export function getPool() {
    if (!isDatabaseConfigured()) {
        const error = new Error("Database is not configured");
        error.code = "DATABASE_NOT_CONFIGURED";
        throw error;
    }
    if (!globalForDatabase.eipPool) {
        const pool = new Pool({
            connectionString: process.env.DATABASE_URL,
            max: 10,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 5000,
            statement_timeout: 10000,
            application_name: "eip-student-portal",
        });
        pool.on("error", (error) => console.error("Database pool error:", error.code || "UNKNOWN"));
        globalForDatabase.eipPool = pool;
    }
    return globalForDatabase.eipPool;
}

export async function query(text, parameters = []) {
    return getPool().query(text, parameters);
}
