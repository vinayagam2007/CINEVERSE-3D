import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  createBookingChecked,
  getBookingsByIds,
  getBookingsForUser,
  getRewardsForUser,
} from "@/lib/db";
import { notifyBookingConfirmed } from "@/lib/notifications";
import { chargeBooking, PaymentConfigError } from "@/lib/payments";
import { discountFor, findPromo, pointsFor } from "@/lib/promos";
import { resolveRedemption } from "@/lib/rewards";
import { clientAddress, rateLimit } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request";
import { buildSeatLayout } from "@/lib/seatmap";
import { getShow } from "@/lib/shows";
import { isValidEmail, isValidPhone } from "@/lib/utils";
import type { BookingSeat } from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_SEATS = 10;
const FEE_PER_SEAT = 30;

interface BookingBody {
  showId?: unknown;
  seats?: unknown;
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  promo?: unknown;
  redeemPoints?: unknown;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to complete your booking." },
      { status: 401 },
    );
  }

  const limit = rateLimit(
    `booking:${user.id}:${clientAddress(request)}`,
    15,
    60_000,
  );
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many booking attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: BookingBody;
  try {
    body = (await request.json()) as BookingBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const showId = asString(body.showId);
  const show = getShow(showId);
  if (!show) {
    return NextResponse.json(
      { error: "That show is no longer available. Pick another showtime." },
      { status: 400 },
    );
  }

  const seatIds = Array.isArray(body.seats)
    ? Array.from(
        new Set(body.seats.filter((seat): seat is string => typeof seat === "string")),
      )
    : [];

  if (!seatIds.length) {
    return NextResponse.json(
      { error: "Pick at least one seat before paying." },
      { status: 400 },
    );
  }
  if (seatIds.length > MAX_SEATS) {
    return NextResponse.json(
      { error: `You can book up to ${MAX_SEATS} seats at a time.` },
      { status: 400 },
    );
  }

  const name = asString(body.name);
  const email = asString(body.email);
  const phone = asString(body.phone);

  if (name.length < 2) {
    return NextResponse.json(
      { error: "Please enter your full name." },
      { status: 400 },
    );
  }
  if (!isValidEmail(email)) {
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

  const layout = buildSeatLayout(show.surcharge);
  const layoutById = new Map(layout.map((seat) => [seat.id, seat]));
  const invalid = seatIds.filter((id) => !layoutById.has(id));
  if (invalid.length) {
    return NextResponse.json(
      { error: "One or more seats are not valid for this show." },
      { status: 400 },
    );
  }

  const seats: BookingSeat[] = seatIds
    .map((id) => {
      const seat = layoutById.get(id)!;
      return {
        id: seat.id,
        row: seat.row,
        number: seat.number,
        tier: seat.tier,
        price: seat.price,
      };
    })
    .sort((a, b) =>
      a.row === b.row ? a.number - b.number : a.row.localeCompare(b.row),
    );

  const seatTotal = seats.reduce((sum, seat) => sum + seat.price, 0);
  const fee = seats.length * FEE_PER_SEAT;
  const promoCode = findPromo(asString(body.promo))?.code;
  const discount = discountFor(seatTotal, promoCode);

  // Reward points are validated against the live balance at the moment of
  // checkout. A cancelled booking releases its points automatically because
  // only confirmed bookings contribute to the balance.
  const payable = Math.max(0, seatTotal + fee - discount);
  const rewards = await getRewardsForUser(user.id);
  const requestedPoints = Number(
    typeof body.redeemPoints === "number" || typeof body.redeemPoints === "string"
      ? body.redeemPoints
      : 0,
  );
  const redemption = resolveRedemption(
    Number.isFinite(requestedPoints) ? requestedPoints : 0,
    rewards.balance,
    payable,
  );
  const total = Math.max(0, payable - redemption.discount);

  let payment;
  try {
    payment = await chargeBooking({ userId: user.id, showId: show.id, amount: total });
  } catch (error) {
    if (error instanceof PaymentConfigError) {
      return NextResponse.json(
        { error: "Payments are not configured on this deployment." },
        { status: 503 },
      );
    }
    console.error("[bookings] payment error", error);
    return NextResponse.json(
      { error: "Payment could not be completed. Nothing was charged." },
      { status: 502 },
    );
  }

  try {
    const result = await createBookingChecked({
      userId: user.id,
      showId: show.id,
      movieId: show.movieId,
      movieTitle: show.movie.title,
      posterVariant: show.movie.posterVariant,
      accent: show.movie.accent,
      accent2: show.movie.accent2,
      date: show.date,
      time: show.startLabel,
      format: show.format,
      screen: show.screen,
      venue: show.venue.name,
      seats,
      seatTotal,
      fee,
      discount,
      promoCode,
      pointsEarned: pointsFor(total),
      pointsRedeemed: redemption.points || undefined,
      rewardDiscount: redemption.discount || undefined,
      total,
      name,
      email,
      phone,
      status: "confirmed",
      payment,
    });

    if ("conflict" in result) {
      return NextResponse.json(
        {
          error: `Those seats were just taken: ${result.conflict.join(", ")}. Please pick another.`,
          conflict: result.conflict,
        },
        { status: 409 },
      );
    }

    const { booking } = result;
    void notifyBookingConfirmed(booking, new URL(request.url).origin);
    return NextResponse.json(
      { id: booking.id, code: booking.code },
      { status: 201 },
    );
  } catch (error) {
    console.error("[bookings] could not persist booking", error);
    return NextResponse.json(
      { error: "The booking could not be saved. Please try again." },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to view your bookings." },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(request.url);
  const ids = (searchParams.get("ids") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 30);

  const bookings = ids.length
    ? (await getBookingsByIds(ids)).filter(
        (booking) => booking.userId === user.id,
      )
    : await getBookingsForUser(user.id);

  return NextResponse.json(
    { bookings },
    { headers: { "Cache-Control": "no-store" } },
  );
}
