import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BookingExperience } from "@/components/booking/BookingExperience";
import { bookedSeatIds } from "@/lib/db";
import { buildSeatLayout, presoldSeatIds } from "@/lib/seatmap";
import { getShow } from "@/lib/shows";
import { formatLongDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pick your seats in 3D",
};

export default async function BookPage({
  params,
}: {
  params: Promise<{ showId: string }>;
}) {
  const { showId } = await params;
  const show = getShow(showId);
  if (!show) notFound();

  const layout = buildSeatLayout(show.surcharge);
  const booked = await bookedSeatIds(show.id);
  const presold = presoldSeatIds(show.id);

  const seats = layout.map((seat) => ({
    ...seat,
    sold: presold.has(seat.id) || booked.has(seat.id),
  }));

  return (
    <BookingExperience
      movie={show.movie}
      show={{
        id: show.id,
        date: show.date,
        startLabel: show.startLabel,
        format: show.format,
        screen: show.screen,
        venue: show.venue.name,
        surcharge: show.surcharge,
      }}
      dateLabel={formatLongDate(show.date)}
      seats={seats}
    />
  );
}
