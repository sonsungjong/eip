import { NextResponse } from "next/server";
import { apiError, apiUser, AuthError } from "@/lib/auth";
import { assertSameOrigin, readJsonBody } from "@/lib/auth-validation";
import { getPool } from "@/lib/db";
import { updateStudentStatus } from "@/lib/student-management";

export async function PATCH(request, context) {
    let client;
    try {
        assertSameOrigin(request);
        const admin = await apiUser({ admin: true });
        const { id } = await context.params;
        if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)) throw new AuthError("학생 정보를 확인해 주세요.");
        const { status } = await readJsonBody(request);
        if (!["active", "pending", "blocked"].includes(status)) throw new AuthError("올바른 승인 상태를 선택해 주세요.");
        client = await getPool().connect();
        await client.query("BEGIN");
        const user = await updateStudentStatus(client, { status, adminId: admin.id, studentId: id });
        await client.query("COMMIT");
        return NextResponse.json({ user });
    } catch (error) {
        if (client) await client.query("ROLLBACK");
        return apiError(error);
    } finally {
        client?.release();
    }
}
