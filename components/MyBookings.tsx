"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Loader2,
  MapPin,
  QrCode,
  Ticket,
  TicketX,
} from "lucide-react";
import type { Booking } from "@/lib/types";
import { formatLongDate, inr, seatList } from "@/lib/utils";

type Filter = "upcoming" | "past" | "cancelled";

function isCancelled(booking: Booking): boolean {
  return (booking.status ?? "confirmed") === "cancelled";
}

/** Bookings store a display label ("10:30 AM"), not a raw 24h time. */
function bookingStart(booking: Booking): number | null {
  const match = booking.time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hour = Number(match[1]) % 12;
  if (match[3].toUpperCase() === "PM") hour += 12;
  const date = new Date(
    `${booking.date}T${String(hour).padStart(2, "0")}:${match[2]}:00`,
  );
  const time = date.getTime();
  return Number.isNaN(time) ? null : time;
}

function isUpcoming(booking: Booking): boolean {
  if (isCancelled(booking)) return false;
  const start = bookingStart(booking);
  return start === null ? true : start > Date.now();
}

export function MyBookings() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("upcoming");
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const response = await fetch("/api/bookings", {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error("Could not load your bookings.");
    const data = (await response.json()) as { bookings: Booking[] };
    return data.bookings;
  }, []);

  useEffect(() => {
    let active = true;
    load()
      .then((next) => {
        if (active) setBookings(next);
      })
      .catch(() => {
        if (!active) return;
        setError("We could not load your bookings right now.");
        setBookings([]);
      });
    return () => {
      active = false;
    };
  }, [load]);

  const counts = useMemo(() => {
    const list = bookings ?? [];
    return {
      upcoming: list.filter(isUpcoming).length,
      past: list.filter(
        (booking) => !isCancelled(booking) && !isUpcoming(booking),
      ).length,
      cancelled: list.filter(isCancelled).length,
    };
  }, [bookings]);

  const visible = useMemo(() => {
    const list = bookings ?? [];
    if (filter === "upcoming") return list.filter(isUpcoming);
    if (filter === "cancelled") return list.filter(isCancelled);
    return list.filter(
      (booking) => !isCancelled(booking) && !isUpcoming(booking),
    );
  }, [bookings, filter]);

  async function cancelBooking(booking: Booking) {
    if (cancelling) return;
    if (
      !window.confirm(
        `Cancel ${seatList(booking.seats)} for ${booking.movieTitle}? The demo payment will be refunded.`,
      )
    ) {
      return;
    }
    setCancelling(booking.id);
    setActionError(null);
    try {
      const response = await fetch(`/api/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      const data = (await response.json()) as {
        booking?: Booking;
        error?: string;
      };
      if (!response.ok || !data.booking) {
        setActionError(data.error ?? "Could not cancel that booking.");
        return;
      }
      setBookings((prev) =>
        (prev ?? []).map((item) =>
          item.id === booking.id ? (data.booking as Booking) : item,
        ),
      );
      setFilter("cancelled");
    } catch {
      setActionError("Network error. Try again.");
    } finally {
      setCancelling(null);
    }
  }

  return (
    <section className="container-x py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">My bookings</p>
        <h1 className="mt-2 font-display text-4xl font-black tracking-tight sm:text-5xl">
          Your tickets.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-mist">
          Every booking made with your Cineverse account lives here, with the
          QR code ready for the gate. Cancel before the show starts for a full
          demo refund.
        </p>
      </div>

      {bookings && bookings.length > 0 ? (
        <div className="mt-8 inline-flex flex-wrap gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
          {(
            [
              ["upcoming", "Upcoming"],
              ["past", "Past"],
              ["cancelled", "Cancelled"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
              className={`rounded-full px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] transition ${
                filter === key
                  ? "bg-gold text-goldink"
                  : "text-white/50 hover:text-white"
              }`}
            >
              {label}
              <span className="ml-1.5 opacity-60">{counts[key]}</span>
            </button>
          ))}
        </div>
      ) : null}

      {actionError ? (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-ember/30 bg-ember/10 px-3 py-2 text-[11px] font-semibold text-ember"
        >
          {actionError}
        </p>
      ) : null}

      {bookings === null ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {[0, 1].map((item) => (
            <div
              key={item}
              className="h-[210px] animate-pulse rounded-2xl border border-white/10 bg-white/[0.02]"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-white/10 bg-panel/60 px-6 py-14 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-gold/25 bg-gold/10 text-gold">
            <Ticket size={24} />
          </span>
          <h2 className="mt-4 font-display text-2xl font-extrabold">
            No tickets yet
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-mist">
            {error ??
              "Pick a movie, step into the 3D hall and your first ticket will show up here."}
          </p>
          <Link href="/" className="btn-primary mt-6">
            Browse now showing <ArrowRight size={15} />
          </Link>
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-12 text-center">
          <TicketX size={22} className="mx-auto text-gold/60" />
          <p className="mt-3 text-sm text-mist">
            {filter === "upcoming"
              ? "No upcoming shows on this account."
              : filter === "cancelled"
                ? "You have not cancelled any bookings."
                : "No past bookings yet."}
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-1 text-[11px] font-bold text-gold hover:underline"
          >
            Find a show <ArrowRight size={11} />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {visible.map((booking) => {
            const cancelled = isCancelled(booking);
            return (
              <article
                key={booking.id}
                className={`keep-dark group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#12121d] to-[#090910] p-5 transition hover:border-white/25 hover:shadow-[0_24px_60px_-30px_rgba(0,0,0,0.9)] ${
                  cancelled ? "opacity-70" : ""
                }`}
              >
                <div
                  className="pointer-events-none absolute -right-14 -top-16 h-40 w-40 rounded-full opacity-20 blur-3xl transition group-hover:opacity-35"
                  style={{ background: booking.accent }}
                  aria-hidden
                />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-gold">
                      {booking.code}
                    </p>
                    <h2 className="mt-1.5 font-display text-xl font-extrabold leading-tight">
                      {booking.movieTitle}
                    </h2>
                    <p className="mt-1 text-[10px] font-semibold text-mist">
                      {booking.format} · {booking.venue ?? "CINEVERSE Chennai"}
                    </p>
                  </div>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-white/60 transition group-hover:border-gold/40 group-hover:text-gold">
                    <QrCode size={16} />
                  </span>
                </div>

                <div className="relative mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-3 text-[10px]">
                  <span className="flex items-center gap-1.5 text-white/55">
                    <CalendarDays size={11} className="text-gold" />
                    {formatLongDate(booking.date)}
                  </span>
                  <span className="flex items-center gap-1.5 text-white/55">
                    <Clock3 size={11} className="text-gold" />
                    {booking.time}
                  </span>
                  <span className="flex items-center gap-1.5 text-white/55">
                    <MapPin size={11} className="text-gold" />
                    {booking.screen.split(" · ")[0]}
                  </span>
                  <span className="flex items-center gap-1.5 font-semibold text-white/70">
                    <Ticket size={11} className="text-gold" />
                    {seatList(booking.seats)}
                  </span>
                </div>

                <div className="relative mt-3 flex items-center justify-between border-t border-dashed border-white/10 pt-3">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.14em] ${
                      cancelled
                        ? "border-ember/25 bg-ember/10 text-ember"
                        : booking.checkedInAt
                          ? "border-sky-400/25 bg-sky-400/10 text-sky-300"
                          : "border-emerald-400/25 bg-emerald-400/10 text-emerald-400"
                    }`}
                  >
                    {cancelled
                      ? "Cancelled · refunded"
                      : booking.checkedInAt
                        ? "Checked in"
                        : "Confirmed"}
                  </span>
                  <span className="text-sm font-extrabold text-gold">
                    {inr(booking.total)}
                  </span>
                </div>

                <div className="relative mt-3 flex items-center justify-between gap-2">
                  <Link
                    href={`/ticket/${booking.id}`}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-gold hover:underline"
                  >
                    View ticket <ArrowRight size={11} />
                  </Link>
                  {!cancelled ? (
                    <button
                      type="button"
                      onClick={() => void cancelBooking(booking)}
                      disabled={cancelling === booking.id}
                      className="inline-flex items-center gap-1 rounded-full border border-white/12 px-2.5 py-1 text-[9px] font-bold text-white/50 transition hover:border-ember/40 hover:text-ember disabled:opacity-50"
                    >
                      {cancelling === booking.id ? (
                        <Loader2 size={10} className="animate-spin" />
                      ) : (
                        <TicketX size={10} />
                      )}
                      Cancel
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {bookings && bookings.length > 0 ? (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-[10px] text-white/35">
          <span>
            Showing {visible.length} of {bookings.length} booking
            {bookings.length > 1 ? "s" : ""} on your account.
          </span>
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-bold text-gold hover:underline"
          >
            Book another show <ArrowRight size={11} />
          </Link>
        </div>
      ) : null}
    </section>
  );
}
