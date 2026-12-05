/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import QRCode from "qrcode";
import {
  Armchair,
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  MapPin,
  QrCode,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { Poster } from "@/components/Poster";
import { TicketActions } from "@/components/TicketActions";
import { getCurrentUser } from "@/lib/auth";
import { getBooking } from "@/lib/db";
import { getMovie } from "@/lib/movies";
import { ticketQrPayload } from "@/lib/ticket";
import { formatDateTime, formatLongDate, inr, seatList } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const booking = await getBooking(id);
  return {
    title: booking ? `${booking.movieTitle} — e-ticket ${booking.code}` : "Ticket",
  };
}

export default async function TicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const booking = await getBooking(id);
  if (!booking) notFound();

  const user = await getCurrentUser();
  // Older bookings were stored without a userId; fall back to the purchaser's
  // email so legacy tickets stay viewable by their owner and nobody else.
  const ownsBooking = booking.userId
    ? booking.userId === user?.id
    : Boolean(
        user &&
          booking.email &&
          booking.email.toLowerCase() === user.email.toLowerCase(),
      );
  if (!ownsBooking) notFound();

  const cancelled = (booking.status ?? "confirmed") === "cancelled";
  const checkedIn = Boolean(booking.checkedInAt);

  const movie = getMovie(booking.movieId);
  const qr = await QRCode.toDataURL(
    ticketQrPayload(booking.code),
    {
      width: 360,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#08080f", light: "#ffffff" },
    },
  );

  return (
    <section className="relative overflow-hidden py-10 sm:py-14">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div
          className="absolute left-1/2 top-0 h-[420px] w-[620px] -translate-x-1/2 rounded-full opacity-20 blur-[130px]"
          style={{ background: booking.accent }}
        />
        <div className="absolute inset-0 dot-grid opacity-[0.12]" />
      </div>

      <div className="container-x relative max-w-[980px]">
        <div className="text-center print-hide">
          <div
            className={`mx-auto grid h-14 w-14 place-items-center rounded-full border ${
              cancelled
                ? "border-ember/30 bg-ember/10 text-ember"
                : "border-emerald-400/30 bg-emerald-400/10 text-emerald-400"
            }`}
          >
            {cancelled ? <QrCode size={26} strokeWidth={2.4} /> : <Check size={26} strokeWidth={3} />}
          </div>
          <p className="eyebrow mt-4">
            {cancelled ? "Booking cancelled" : "Booking confirmed"}
          </p>
          <h1 className="mt-2 font-display text-3xl font-black tracking-tight sm:text-4xl">
            {cancelled
              ? "This ticket has been refunded."
              : "You're going to the movies."}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-mist">
            {cancelled
              ? "The seats were released and the demo payment refunded. Book another show whenever you're ready."
              : `${booking.name.split(" ")[0]}, your seats are locked. Show the QR below at the gate — no printout needed.`}
          </p>
        </div>

        <div className="keep-dark print-ticket relative mt-8 overflow-hidden rounded-[28px] border border-white/15 bg-gradient-to-br from-[#12121e] via-[#0b0b13] to-[#07070d] shadow-[0_50px_120px_-40px_rgba(0,0,0,0.95)]">
          <div
            className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full opacity-25 blur-[90px]"
            style={{ background: booking.accent }}
            aria-hidden
          />
          <div className="relative grid md:grid-cols-[1fr_280px]">
            <div className="p-5 sm:p-8">
              <div className="flex gap-4">
                <div className="w-[80px] shrink-0 overflow-hidden rounded-xl border border-white/15 sm:w-[96px]">
                  {movie ? (
                    <Poster movie={movie} />
                  ) : (
                    <div
                      className="aspect-[2/3] w-full"
                      style={{ background: booking.accent }}
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.16em] text-gold">
                      E-Ticket · {booking.format}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.14em] ${
                        cancelled
                          ? "border-ember/25 bg-ember/10 text-ember"
                          : checkedIn
                            ? "border-sky-400/25 bg-sky-400/10 text-sky-300"
                            : "border-emerald-400/25 bg-emerald-400/10 text-emerald-400"
                      }`}
                    >
                      {cancelled
                        ? "Cancelled"
                        : checkedIn
                          ? "Checked in"
                          : "Confirmed"}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-black leading-tight sm:text-3xl">
                    {booking.movieTitle}
                  </h2>
                  <p className="mt-1 text-[11px] font-semibold text-mist">
                    {formatLongDate(booking.date)} · {booking.time}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[10px] text-white/40">
                    <MapPin size={10} className="text-gold" /> {booking.screen} ·{" "}
                    {booking.venue ?? "CINEVERSE Chennai"}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 sm:grid-cols-4">
                <Info
                  icon={<CalendarDays size={13} />}
                  label="Date"
                  value={formatLongDate(booking.date)}
                />
                <Info
                  icon={<Clock3 size={13} />}
                  label="Showtime"
                  value={booking.time}
                />
                <Info
                  icon={<Armchair size={13} />}
                  label="Seats"
                  value={seatList(booking.seats)}
                />
                <Info
                  icon={<Ticket size={13} />}
                  label="Screen"
                  value={booking.format}
                />
              </div>

              <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-white/10 pt-5">
                <div>
                  <p className="label">Booked for</p>
                  <p className="text-sm font-bold">{booking.name}</p>
                  <p className="text-[10px] text-white/40">
                    {booking.email} · {booking.phone}
                  </p>
                </div>
                <div className="text-right">
                  <p className="label">Total paid</p>
                  <p className="font-display text-2xl font-black text-gold">
                    {inr(booking.total)}
                  </p>
                  <p className="text-[9px] text-white/35">
                    incl. {inr(booking.fee)} convenience fee
                    {booking.discount
                      ? ` · ${booking.promoCode ?? "promo"} saved ${inr(booking.discount)}`
                      : ""}
                  </p>
                  {booking.pointsEarned ? (
                    <p className="mt-0.5 text-[9px] font-semibold text-emerald-400/80">
                      +{booking.pointsEarned} reward points
                    </p>
                  ) : null}
                  {booking.pointsRedeemed ? (
                    <p className="mt-0.5 text-[9px] font-semibold text-sky-300/80">
                      −{inr(booking.rewardDiscount ?? booking.pointsRedeemed)} ·{" "}
                      {booking.pointsRedeemed} pts redeemed
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="mt-6 border-t border-white/10 pt-5">
                <TicketActions code={booking.code} bookingId={booking.id} />
                <p className="mt-3 flex items-center gap-1.5 text-[9px] text-white/30">
                  <ShieldCheck size={11} className="text-emerald-400" /> Booked on{" "}
                  {formatDateTime(booking.createdAt)} · Demo payment
                </p>
              </div>
            </div>

            <div className="relative flex flex-col items-center justify-center gap-3 border-t border-dashed border-white/20 bg-white/[0.015] p-6 md:border-l md:border-t-0">
              <span className="absolute -left-3 top-8 hidden h-6 w-6 rounded-full border border-white/10 bg-void md:block" />
              <span className="absolute -left-3 bottom-8 hidden h-6 w-6 rounded-full border border-white/10 bg-void md:block" />

              <div
                className={`relative rounded-2xl bg-white p-2.5 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.9)] ${
                  cancelled ? "opacity-30" : ""
                }`}
              >
                <img
                  src={qr}
                  alt={`QR code for booking ${booking.code}`}
                  width={184}
                  height={184}
                  className="h-[168px] w-[168px]"
                />
                {cancelled ? (
                  <span className="absolute inset-0 grid place-items-center rounded-2xl bg-black/40">
                    <span className="rotate-[-12deg] rounded-lg border-2 border-ember bg-black/70 px-3 py-1 text-[11px] font-black uppercase tracking-[0.24em] text-ember">
                      Void
                    </span>
                  </span>
                ) : null}
              </div>
              <div className="text-center">
                <p className="flex items-center justify-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-white/35">
                  <QrCode size={11} /> Scan at the gate
                </p>
                <p className="mt-1.5 font-mono text-sm font-bold tracking-[0.18em] text-gold">
                  {booking.code}
                </p>
                <p className="mt-1 text-[9px] text-white/25">
                  {booking.seats.length} seat
                  {booking.seats.length > 1 ? "s" : ""} · {booking.format}
                </p>
              </div>
              <div className="mt-1 grid w-full grid-cols-3 gap-1">
                {booking.seats.map((seat) => (
                  <span
                    key={seat.id}
                    className="rounded-md border border-white/10 bg-white/[0.03] py-1 text-center text-[9px] font-bold text-white/60"
                  >
                    {seat.id}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="print-hide mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/my-bookings" className="btn-ghost">
            My bookings
          </Link>
          <Link href="/" className="btn-primary">
            Book another show <ArrowRight size={15} />
          </Link>
        </div>

        <p className="print-hide mx-auto mt-5 max-w-md text-center text-[10px] leading-relaxed text-white/30">
          Gates open 15 minutes before showtime. Outside food is not allowed.
          This ticket is valid for one entry per seat.
        </p>
      </div>
    </section>
  );
}

function Info({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="flex items-center gap-1 text-[8px] font-bold uppercase tracking-[0.16em] text-white/35">
        <span className="text-gold">{icon}</span>
        {label}
      </p>
      <p className="mt-1 text-[11.5px] font-bold leading-tight text-white/85">
        {value}
      </p>
    </div>
  );
}
