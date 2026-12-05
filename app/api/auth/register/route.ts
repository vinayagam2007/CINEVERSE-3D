import { NextResponse } from "next/server";
import { hashPassword, startSession } from "@/lib/auth";
import { createUser, toPublicUser } from "@/lib/db";
import { clientAddress, rateLimit } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request";
import { isValidEmail, isValidPhone } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface RegisterBody {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  password?: unknown;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const limit = rateLimit(
    `register:${clientAddress(request)}`,
    5,
    10 * 60_000,
  );
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many accounts created from this connection. Try later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: RegisterBody;
  try {
    body = (await request.json()) as RegisterBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const name = asString(body.name);
  const email = asString(body.email).toLowerCase();
  const phone = asString(body.phone);
  const password = typeof body.password === "string" ? body.password : "";

  if (name.length < 2 || name.length > 60) {
    return NextResponse.json(
      { error: "Please enter your full name." },
      { status: 400 },
    );
  }
  if (!isValidEmail(email) || email.length > 160) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }
  if (!isValidPhone(phone)) {
    return NextResponse.json(
      { error: "Please enter a valid mobile number." },
      { status: 400 },
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters." },
      { status: 400 },
    );
  }
  if (password.length > 128) {
    return NextResponse.json(
      { error: "Password is too long." },
      { status: 400 },
    );
  }

  const user = await createUser({
    name,
    email,
    phone,
    passwordHash: hashPassword(password),
  });

  if (!user) {
    return NextResponse.json(
      { error: "An account with this email already exists. Try signing in." },
      { status: 409 },
    );
  }

  await startSession(user.id);
  return NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
}
