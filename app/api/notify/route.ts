import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { addInterest, countInterests } from "@/lib/db";
import { getMovie } from "@/lib/movies";
import { clientAddress, rateLimit } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request";
import { isValidEmail } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Coming-soon alert. Stores the email against the movie; when a real mail
 * provider is configured, `lib/notifications.ts` is the place to send the
 * "tickets are live" message from a scheduled job.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const limit = rateLimit(
    `notify:${clientAddress(request)}`,
    20,
    10 * 60_000,
  );
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many requests. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: { movieId?: unknown; email?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const movieId = typeof body.movieId === "string" ? body.movieId.trim() : "";
  const movie = getMovie(movieId);
  if (!movie) {
    return NextResponse.json({ error: "Unknown movie." }, { status: 404 });
  }

  const user = await getCurrentUser();
  const email =
    typeof body.email === "string" && body.email.trim()
      ? body.email.trim().toLowerCase()
      : user?.email ?? "";

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }

  await addInterest({ movieId: movie.id, email, userId: user?.id });
  const count = await countInterests(movie.id);

  return NextResponse.json({ ok: true, count });
}
