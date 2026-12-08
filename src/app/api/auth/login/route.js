import { NextResponse } from "next/server";
import { apiError, AuthError, consumeRateLimit, createSession, publicUser } from "@/lib/auth";
import { assertSameOrigin, readJsonBody, validateCredentials, verifyPassword } from "@/lib/auth-validation";
import { query } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request) {
    try {
        assertSameOrigin(request);
        const { email, password } = validateCredentials(await readJsonBody(request));
        await consumeRateLimit(request, email);
        const result = await query(
            "SELECT id, name, email, username, password_hash, role, status FROM eip.users WHERE email = $1 OR (role = 'admin' AND username = $1)",
            [email],
        );
        const user = result.rows[0];
        if (!await verifyPassword(password, user?.password_hash)) throw new AuthError("아이디 또는 비밀번호를 확인해 주세요.", 401);
        if (user.status === "pending") throw new AuthError("선생님의 가입 승인을 기다리고 있습니다.", 403);
        if (user.status !== "active") throw new AuthError("이용이 중지된 계정입니다. 선생님께 문의해 주세요.", 403);
        await createSession(user.id);
        return NextResponse.json({ user: publicUser(user) }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        return apiError(error);
    }
}
