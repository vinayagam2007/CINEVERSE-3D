import { NextResponse } from "next/server";
import { createPasswordReset, findUserByEmail, toPublicUser } from "@/lib/db";
import { notifyPasswordReset } from "@/lib/notifications";
import { clientAddress, rateLimit } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request";
import { isValidEmail } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface ForgotBody {
  email?: unknown;
}

/**
 * Starts a password reset. The response is intentionally identical whether or
 * not the email exists, so the endpoint cannot be used to enumerate accounts.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const ip = clientAddress(request);
  const limit = rateLimit(`forgot:ip:${ip}`, 6, 10 * 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many reset requests. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: ForgotBody;
  try {
    body = (await request.json()) as ForgotBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }

  const perEmail = rateLimit(`forgot:email:${email}`, 3, 10 * 60_000);
  if (!perEmail.ok) {
    // Same generic success response: no account state leaks through timing.
    return NextResponse.json({ ok: true });
  }

  const user = await findUserByEmail(email);
  if (user) {
    const reset = await createPasswordReset(user.id);
    if (reset) {
      const origin = new URL(request.url).origin;
      const resetUrl = `${origin}/reset-password?token=${encodeURIComponent(reset.token)}`;
      try {
        await notifyPasswordReset(toPublicUser(user), resetUrl);
      } catch (error) {
        console.error("[auth] could not send password reset", error);
      }
    }
  }

  return NextResponse.json({ ok: true });
}
