import { NextResponse } from "next/server";
import { apiError, consumeRateLimit, publicUser, randomUUID } from "@/lib/auth";
import { assertSameOrigin, hashPassword, readJsonBody, validateCredentials } from "@/lib/auth-validation";
import { query } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request) {
    try {
        assertSameOrigin(request);
        const { name, email, password } = validateCredentials(await readJsonBody(request), { registration: true });
        await consumeRateLimit(request, email, "register");
        const passwordHash = await hashPassword(password);
        const result = await query(
            `INSERT INTO eip.users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)
             ON CONFLICT (email) DO NOTHING RETURNING id, name, email, role, status`,
            [randomUUID(), name, email, passwordHash],
        );
        if (!result.rows[0]) return NextResponse.json({ error: "이미 가입된 이메일입니다. 로그인을 이용해 주세요." }, { status: 409 });
        return NextResponse.json({ message: "가입 신청이 완료되었습니다. 선생님이 승인한 후 로그인할 수 있습니다.", user: publicUser(result.rows[0]) }, { status: 201 });
    } catch (error) {
        return apiError(error);
    }
}
