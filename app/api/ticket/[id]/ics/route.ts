import { getCurrentUser } from "@/lib/auth";
import { buildIcs } from "@/lib/calendar";
import { getBooking } from "@/lib/db";
import { getMovie } from "@/lib/movies";

export const dynamic = "force-dynamic";

/** Downloads an iCalendar event for this booking. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const booking = await getBooking(id);
  if (!booking) return new Response("Not found", { status: 404 });

  const user = await getCurrentUser();
  const ownsBooking = booking.userId
    ? booking.userId === user?.id
    : Boolean(
        user &&
          booking.email &&
          booking.email.toLowerCase() === user.email.toLowerCase(),
      );
  if (!ownsBooking) return new Response("Not found", { status: 404 });

  const movie = getMovie(booking.movieId);
  const origin = new URL(request.url).origin;
  const ics = buildIcs(booking, {
    durationMinutes: movie?.duration ?? 150,
    ticketUrl: `${origin}/ticket/${booking.id}`,
  });
  if (!ics) return new Response("Could not build calendar event", { status: 400 });

  return new Response(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="cineverse-${booking.code}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
