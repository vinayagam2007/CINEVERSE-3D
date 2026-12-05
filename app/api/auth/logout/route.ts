import { NextResponse } from "next/server";
import { endSession } from "@/lib/auth";
import { isSameOrigin } from "@/lib/request";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }
  await endSession();
  return NextResponse.json({ ok: true });
}
