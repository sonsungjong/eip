import { NextResponse } from "next/server";
import { apiError, deleteSession } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/auth-validation";

export async function POST(request) {
    try {
        assertSameOrigin(request);
        await deleteSession();
        return NextResponse.json({ ok: true });
    } catch (error) {
        return apiError(error);
    }
}
