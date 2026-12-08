import { NextResponse } from "next/server";
import { apiError, apiUser, AuthError, getUserProgress } from "@/lib/auth";
import { assertSameOrigin, readJsonBody } from "@/lib/auth-validation";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const user = await apiUser();
        const items = await getUserProgress(user.id);
        return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        return apiError(error);
    }
}

export async function PUT(request) {
    try {
        assertSameOrigin(request);
        const user = await apiUser();
        const body = await readJsonBody(request);
        if (typeof body.resourceId !== "string" || !/^[a-zA-Z0-9가-힣_./():% -]{1,160}$/.test(body.resourceId) || typeof body.completed !== "boolean") throw new AuthError("학습 정보를 확인해 주세요.");
        const result = await query(
            `INSERT INTO eip.student_progress (user_id, lesson_id, completed) VALUES ($1, $2, $3)
             ON CONFLICT (user_id, lesson_id) DO UPDATE SET completed = EXCLUDED.completed, updated_at = now()
             RETURNING lesson_id AS "resourceId", completed, updated_at AS "updatedAt"`,
            [user.id, body.resourceId, body.completed],
        );
        return NextResponse.json({ item: result.rows[0] });
    } catch (error) {
        return apiError(error);
    }
}
