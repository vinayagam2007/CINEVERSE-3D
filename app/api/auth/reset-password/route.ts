import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import {
  appendAudit,
  consumePasswordReset,
  deleteUserSessions,
  findUserById,
  updateUserPassword,
} from "@/lib/db";
import { clientAddress, rateLimit } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request";

export const dynamic = "force-dynamic";

interface ResetBody {
  token?: unknown;
  password?: unknown;
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const limit = rateLimit(
    `reset-password:${clientAddress(request)}`,
    10,
    10 * 60_000,
  );
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: ResetBody;
  try {
    body = (await request.json()) as ResetBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const token = typeof body.token === "string" ? body.token.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!token) {
    return NextResponse.json(
      { error: "This reset link is missing its token." },
      { status: 400 },
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: "The new password must be at least 8 characters." },
      { status: 400 },
    );
  }
  if (password.length > 128) {
    return NextResponse.json(
      { error: "The new password is too long." },
      { status: 400 },
    );
  }

  const userId = await consumePasswordReset(token);
  if (!userId) {
    return NextResponse.json(
      { error: "This reset link is invalid or has expired. Request a new one." },
      { status: 400 },
    );
  }

  const user = await findUserById(userId);
  await updateUserPassword(userId, hashPassword(password));
  await deleteUserSessions(userId);
  await appendAudit({
    actorEmail: user?.email ?? "unknown",
    action: "account.password-reset",
    detail: "Password reset via emailed link; all sessions revoked.",
  });

  return NextResponse.json({ ok: true });
}
