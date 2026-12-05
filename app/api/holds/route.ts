import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createSeatHold, releaseSeatHold } from "@/lib/db";
import { clientAddress, rateLimit } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request";
import { buildSeatLayout } from "@/lib/seatmap";
import { getShow } from "@/lib/shows";

export const dynamic = "force-dynamic";

const MAX_SEATS = 10;

interface HoldBody {
  showId?: unknown;
  seatIds?: unknown;
}

function readShowId(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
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
    `hold:${user.id}:${clientAddress(request)}`,
    40,
    60_000,
  );
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many seat updates. Slow down for a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: HoldBody;
  try {
    body = (await request.json()) as HoldBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const show = getShow(readShowId(body.showId));
  if (!show) {
    return NextResponse.json(
      { error: "That show is no longer available." },
      { status: 404 },
    );
  }

  const seatIds = Array.isArray(body.seatIds)
    ? Array.from(
        new Set(
          body.seatIds.filter((seat): seat is string => typeof seat === "string"),
        ),
      )
    : [];

  if (!seatIds.length || seatIds.length > MAX_SEATS) {
    return NextResponse.json(
      { error: `Hold between 1 and ${MAX_SEATS} seats.` },
      { status: 400 },
    );
  }

  const valid = new Set(
    buildSeatLayout(show.surcharge).map((seat) => seat.id),
  );
  if (seatIds.some((id) => !valid.has(id))) {
    return NextResponse.json(
      { error: "One or more seats are not valid for this show." },
      { status: 400 },
    );
  }

  const result = await createSeatHold(user.id, show.id, seatIds);
  if ("conflict" in result) {
    return NextResponse.json(
      {
        error: `Those seats are already taken: ${result.conflict.join(", ")}.`,
        conflict: result.conflict,
      },
      { status: 409 },
    );
  }

  return NextResponse.json(
    { hold: result.hold },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  let showId = new URL(request.url).searchParams.get("showId") ?? "";
  if (!showId) {
    try {
      const body = (await request.json()) as HoldBody;
      showId = readShowId(body.showId);
    } catch {
      showId = "";
    }
  }

  if (showId) await releaseSeatHold(user.id, showId);
  return NextResponse.json({ ok: true });
}
