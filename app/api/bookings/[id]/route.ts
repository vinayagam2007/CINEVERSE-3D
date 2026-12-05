import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { cancelBooking, getBooking } from "@/lib/db";
import { notifyBookingCancelled } from "@/lib/notifications";
import { isSameOrigin } from "@/lib/request";
import { getShow } from "@/lib/shows";

export const dynamic = "force-dynamic";

/** Cancel a confirmed booking. The demo payment is marked refunded. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const { id } = await params;
  const booking = await getBooking(id);
  if (!booking || booking.userId !== user.id) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  if ((booking.status ?? "confirmed") === "cancelled") {
    return NextResponse.json({ booking });
  }

  if (!getShow(booking.showId)) {
    return NextResponse.json(
      { error: "This show has already started, so the booking can no longer be cancelled." },
      { status: 409 },
    );
  }

  const result = await cancelBooking(booking.id, user.id);
  if ("error" in result) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  void notifyBookingCancelled(result.booking, new URL(request.url).origin);

  return NextResponse.json(
    { booking: result.booking },
    { headers: { "Cache-Control": "no-store" } },
  );
}
