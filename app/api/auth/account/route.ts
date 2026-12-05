import { NextResponse } from "next/server";
import {
  endSession,
  getCurrentUser,
  verifyPassword,
} from "@/lib/auth";
import { deleteUserAccount, findUserById } from "@/lib/db";
import { isSameOrigin } from "@/lib/request";

export const dynamic = "force-dynamic";

interface AccountBody {
  password?: unknown;
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  let body: AccountBody;
  try {
    body = (await request.json()) as AccountBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const password = typeof body.password === "string" ? body.password : "";
  const record = await findUserById(user.id);
  if (!record || !verifyPassword(password, record.passwordHash)) {
    return NextResponse.json(
      { error: "Your password is incorrect." },
      { status: 403 },
    );
  }

  await deleteUserAccount(user.id);
  await endSession();
  return NextResponse.json({ ok: true });
}
