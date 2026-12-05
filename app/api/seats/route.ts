import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSeatAvailability } from "@/lib/db";
import { getShow } from "@/lib/shows";

export const dynamic = "force-dynamic";

/** Live seat availability: paid seats plus other users' temporary holds. */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const showId = new URL(request.url).searchParams.get("showId") ?? "";
  const show = getShow(showId);
  if (!show) {
    return NextResponse.json(
      { error: "That show is no longer available." },
      { status: 404 },
    );
  }

  const availability = await getSeatAvailability(show.id, user.id);
  const sold = Array.from(
    new Set([...availability.booked, ...availability.held]),
  ).sort();

  return NextResponse.json(
    { ...availability, sold, updatedAt: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
