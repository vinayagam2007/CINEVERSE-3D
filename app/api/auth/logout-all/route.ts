import { NextResponse } from "next/server";
import { endSession, getCurrentUser } from "@/lib/auth";
import { deleteUserSessions } from "@/lib/db";
import { isSameOrigin } from "@/lib/request";

export const dynamic = "force-dynamic";

/** Sign out of every device, including this one. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  await deleteUserSessions(user.id);
  await endSession();
  return NextResponse.json({ ok: true });
}
