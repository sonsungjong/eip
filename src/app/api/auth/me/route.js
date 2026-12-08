import { NextResponse } from "next/server";
import { getAuthState } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
    const state = await getAuthState();
    return NextResponse.json(state, { status: state.unavailable ? 503 : 200, headers: { "Cache-Control": "no-store" } });
}
