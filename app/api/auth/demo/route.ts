import { NextResponse } from "next/server";
import {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  hashPassword,
  isDemoEnabled,
  startSession,
} from "@/lib/auth";
import { createUser, findUserByEmail, toPublicUser } from "@/lib/db";
import { clientAddress, rateLimit } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  if (!isDemoEnabled()) {
    return NextResponse.json(
      { error: "The demo account is disabled on this deployment." },
      { status: 403 },
    );
  }

  const limit = rateLimit(
    `demo:${clientAddress(request)}`,
    10,
    5 * 60_000,
  );
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many demo sign-ins. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let user = await findUserByEmail(DEMO_EMAIL);
  if (!user) {
    user = await createUser({
      name: "Demo Moviegoer",
      email: DEMO_EMAIL,
      phone: "9876543210",
      passwordHash: hashPassword(DEMO_PASSWORD),
    });
  }
  if (!user) {
    return NextResponse.json(
      { error: "Could not start the demo account." },
      { status: 500 },
    );
  }

  await startSession(user.id);
  return NextResponse.json({ user: toPublicUser(user) });
}
