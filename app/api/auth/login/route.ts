import { NextResponse } from "next/server";
import { startSession, verifyPassword } from "@/lib/auth";
import { findUserByEmail, toPublicUser } from "@/lib/db";
import { clientAddress, rateLimit } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request";

export const dynamic = "force-dynamic";

interface LoginBody {
  email?: unknown;
  password?: unknown;
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const ip = clientAddress(request);
  const perIp = rateLimit(`login:ip:${ip}`, 20, 5 * 60_000);
  if (!perIp.ok) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Try again in a few minutes." },
      { status: 429, headers: { "Retry-After": String(perIp.retryAfter) } },
    );
  }

  let body: LoginBody;
  try {
    body = (await request.json()) as LoginBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Enter your email and password." },
      { status: 400 },
    );
  }

  const perEmail = rateLimit(`login:email:${email}`, 10, 5 * 60_000);
  if (!perEmail.ok) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Try again in a few minutes." },
      { status: 429, headers: { "Retry-After": String(perEmail.retryAfter) } },
    );
  }

  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json(
      { error: "Email or password is incorrect." },
      { status: 401 },
    );
  }

  await startSession(user.id);
  return NextResponse.json({ user: toPublicUser(user) });
}
