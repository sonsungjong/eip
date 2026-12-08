import { NextResponse } from "next/server";
import { apiError, apiUser } from "@/lib/auth";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        await apiUser({ admin: true });
        const result = await query(
            `SELECT id, name, email, role, status, created_at, approved_at
             FROM eip.users WHERE role = 'student'
             ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'active' THEN 1 ELSE 2 END, created_at DESC LIMIT 500`,
        );
        return NextResponse.json({ students: result.rows }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        return apiError(error);
    }
}
