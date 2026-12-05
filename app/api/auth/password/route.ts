import { NextResponse } from "next/server";
import {
  getCurrentUser,
  getSessionToken,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import {
  deleteUserSessions,
  findUserById,
  updateUserPassword,
} from "@/lib/db";
import { clientAddress, rateLimit } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request";

export const dynamic = "force-dynamic";

interface PasswordBody {
  currentPassword?: unknown;
  newPassword?: unknown;
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const limit = rateLimit(
    `password:${user.id}:${clientAddress(request)}`,
    10,
    10 * 60_000,
  );
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many password attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: PasswordBody;
  try {
    body = (await request.json()) as PasswordBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const currentPassword =
    typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword =
    typeof body.newPassword === "string" ? body.newPassword : "";

  const record = await findUserById(user.id);
  if (!record) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }
  if (!verifyPassword(currentPassword, record.passwordHash)) {
    return NextResponse.json(
      { error: "Your current password is incorrect." },
      { status: 403 },
    );
  }
  if (newPassword.length < 8) {
    return NextResponse.json(
      { error: "The new password must be at least 8 characters." },
      { status: 400 },
    );
  }
  if (newPassword.length > 128) {
    return NextResponse.json(
      { error: "The new password is too long." },
      { status: 400 },
    );
  }
  if (newPassword === currentPassword) {
    return NextResponse.json(
      { error: "Choose a password different from your current one." },
      { status: 400 },
    );
  }

  await updateUserPassword(user.id, hashPassword(newPassword));
  const token = await getSessionToken();
  await deleteUserSessions(user.id, token ?? undefined);

  return NextResponse.json({ ok: true });
}
