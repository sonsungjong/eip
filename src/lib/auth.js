import { randomBytes, randomUUID } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getPool, isDatabaseConfigured, query } from "@/lib/db";
import { AuthError, digestToken, publicUser } from "@/lib/auth-validation";

export const SESSION_COOKIE = "eip_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

export const getAuthState = cache(async () => {
    if (!isDatabaseConfigured()) return { user: null, configured: false, unavailable: false };
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return { user: null, configured: true, unavailable: false };
    try {
        const result = await query(
            `SELECT u.id, u.name, u.email, u.username, u.role, u.status
             FROM eip.sessions s JOIN eip.users u ON u.id = s.user_id
             WHERE s.token_hash = $1 AND s.expires_at > now() AND u.status = 'active'`,
            [digestToken(token)],
        );
        return { user: result.rows[0] ? publicUser(result.rows[0]) : null, configured: true, unavailable: false };
    } catch (error) {
        console.error("Session lookup failed:", error.code || "UNKNOWN");
        return { user: null, configured: true, unavailable: true };
    }
});

export async function getCurrentUser() {
    return (await getAuthState()).user;
}

export async function requireUser() {
    const user = await getCurrentUser();
    if (!user) redirect("/login");
    return user;
}

export async function requireAdmin() {
    const user = await requireUser();
    if (user.role !== "admin") redirect("/");
    return user;
}

export async function apiUser({ admin = false } = {}) {
    const state = await getAuthState();
    if (!state.configured || state.unavailable) throw new AuthError("학습 서버에 연결할 수 없습니다. 담당 선생님께 문의해 주세요.", 503);
    if (!state.user) throw new AuthError("로그인이 필요합니다.", 401);
    if (admin && state.user.role !== "admin") throw new AuthError("관리자 권한이 필요합니다.", 403);
    return state.user;
}

export async function getUserProgress(userId) {
    const result = await query(
        `SELECT lesson_id AS "resourceId", completed, updated_at AS "updatedAt"
         FROM eip.student_progress WHERE user_id = $1 ORDER BY updated_at DESC`,
        [userId],
    );
    return result.rows;
}

export async function createSession(userId) {
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000);
    const client = await getPool().connect();
    try {
        await client.query("BEGIN");
        const current = await client.query("SELECT status FROM eip.users WHERE id = $1 FOR UPDATE", [userId]);
        if (current.rows[0]?.status !== "active") throw new AuthError("승인된 계정만 로그인할 수 있습니다.", 403);
        await client.query("DELETE FROM eip.sessions WHERE user_id = $1 AND expires_at < now()", [userId]);
        await client.query("INSERT INTO eip.sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)", [digestToken(token), userId, expiresAt]);
        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
    (await cookies()).set(SESSION_COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        expires: expiresAt,
    });
}

export async function deleteSession() {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    jar.delete(SESSION_COOKIE);
    if (token && isDatabaseConfigured()) await query("DELETE FROM eip.sessions WHERE token_hash = $1", [digestToken(token)]);
}

export async function consumeRateLimit(request, email, action = "login") {
    const ip = process.env.TRUST_PROXY === "true"
        ? (request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown")
        : "direct";
    const limits = [[`${action}:email:${email}`, action === "register" ? 5 : 10]];
    if (process.env.TRUST_PROXY === "true") limits.push([`${action}:ip:${ip}`, action === "register" ? 20 : 60]);
    for (const [key, limit] of limits) {
        const result = await query(
            `INSERT INTO eip.auth_throttle (bucket_key, attempts, window_started) VALUES ($1, 1, now())
             ON CONFLICT (bucket_key) DO UPDATE SET
               attempts = CASE WHEN eip.auth_throttle.window_started < now() - interval '15 minutes' THEN 1 ELSE eip.auth_throttle.attempts + 1 END,
               window_started = CASE WHEN eip.auth_throttle.window_started < now() - interval '15 minutes' THEN now() ELSE eip.auth_throttle.window_started END
             RETURNING attempts`,
            [digestToken(key)],
        );
        if (result.rows[0].attempts > limit) throw new AuthError("요청이 너무 많습니다. 15분 후 다시 시도해 주세요.", 429);
    }
}

export function apiError(error) {
    if (error instanceof AuthError) return NextResponse.json({ error: error.message }, { status: error.status, headers: { "Cache-Control": "no-store" } });
    console.error("Account request failed:", error.code || "UNKNOWN");
    return NextResponse.json({ error: "학습 서버에 연결할 수 없습니다. 담당 선생님께 문의해 주세요." }, { status: 503, headers: { "Cache-Control": "no-store" } });
}

export { AuthError, publicUser, randomUUID };
