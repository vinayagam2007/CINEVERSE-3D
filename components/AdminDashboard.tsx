"use client";

import { useMemo, useState } from "react";
import {
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Camera,
  Loader2,
  ScanLine,
  TicketX,
  TrendingUp,
} from "lucide-react";
import { QrScanner } from "@/components/QrScanner";
import type { AuditRecord, Booking } from "@/lib/types";
import { formatLongDate, formatDateTime, inr, maskEmail, seatList } from "@/lib/utils";

export function AdminDashboard({
  bookings,
  audit = [],
}: {
  bookings: Booking[];
  audit?: AuditRecord[];
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  const stats = useMemo(() => {
    const confirmed = bookings.filter(
      (booking) => (booking.status ?? "confirmed") === "confirmed",
    );
    return {
      bookings: bookings.length,
      confirmed: confirmed.length,
      cancelled: bookings.length - confirmed.length,
      checkedIn: bookings.filter((booking) => booking.checkedInAt).length,
      revenue: confirmed.reduce((sum, booking) => sum + booking.total, 0),
      seats: confirmed.reduce((sum, booking) => sum + booking.seats.length, 0),
    };
  }, [bookings]);

  async function checkIn(event: React.FormEvent) {
    event.preventDefault();
    await runCheckIn(code.trim());
  }

  async function runCheckIn(rawCode: string) {
    if (!rawCode || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: rawCode }),
      });
      const data = (await response.json()) as {
        booking?: Booking;
        error?: string;
      };
      if (!response.ok || !data.booking) {
        setMessage({
          ok: false,
          text: data.error ?? "Could not check in that ticket.",
        });
        return;
      }
      setMessage({
        ok: true,
        text: `${data.booking.movieTitle} · ${seatList(data.booking.seats)} checked in.`,
      });
      setCode("");
    } catch {
      setMessage({ ok: false, text: "Network error. Try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="container-x py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">Box office</p>
        <h1 className="mt-2 font-display text-4xl font-black tracking-tight sm:text-5xl">
          Occupancy &amp; check-in.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-mist">
          Live view of every booking in the store. Scan or type a ticket code to
          mark it as entered. Access is restricted to{" "}
          <span className="text-white/70">CINEVERSE_ADMIN_EMAILS</span>.
        </p>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={<TrendingUp size={15} />} label="Revenue" value={inr(stats.revenue)} />
        <Stat icon={<BadgeCheck size={15} />} label="Confirmed" value={String(stats.confirmed)} />
        <Stat icon={<CheckCircle2 size={15} />} label="Checked in" value={String(stats.checkedIn)} />
        <Stat icon={<TicketX size={15} />} label="Cancelled" value={String(stats.cancelled)} />
      </div>

      <form
        onSubmit={checkIn}
        className="mt-8 flex flex-col gap-3 rounded-2xl border border-white/10 bg-panel/60 p-4 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label className="label" htmlFor="checkin-code">
            Ticket code
          </label>
          <div className="relative">
            <ScanLine
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/30"
            />
            <input
              id="checkin-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="CV3D-XXXXXX"
              className="input pl-9 font-mono tracking-[0.12em]"
              autoComplete="off"
            />
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => setScanning(true)}
            className="btn-ghost px-5 py-2.5"
          >
            <Camera size={15} /> Scan camera
          </button>
          <button type="submit" disabled={busy} className="btn-primary px-6 py-2.5">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <ScanLine size={15} />}
            Check in
          </button>
        </div>
      </form>

      {message ? (
        <p
          role="status"
          className={`mt-3 rounded-xl border px-3 py-2 text-[11px] font-semibold ${
            message.ok
              ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
              : "border-ember/30 bg-ember/10 text-ember"
          }`}
        >
          {message.text}
        </p>
      ) : null}

      {scanning ? (
        <QrScanner
          onDetect={(value) => {
            setScanning(false);
            void runCheckIn(value.trim());
          }}
          onClose={() => setScanning(false)}
        />
      ) : null}

      <div className="mt-8 overflow-hidden rounded-2xl border border-white/10">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[11px]">
            <thead className="bg-white/[0.04] text-[9px] font-bold uppercase tracking-[0.14em] text-white/40">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Movie / show</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {bookings.map((booking) => {
                const cancelled =
                  (booking.status ?? "confirmed") === "cancelled";
                return (
                  <tr key={booking.id} className={cancelled ? "opacity-50" : ""}>
                    <td className="px-4 py-3 font-mono font-bold text-gold">
                      {booking.code}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-white/85">{booking.movieTitle}</p>
                      <p className="mt-0.5 text-white/40">
                        {formatLongDate(booking.date)} · {booking.time} ·{" "}
                        {booking.format}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-white/60">
                      {seatList(booking.seats)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-white/70">{booking.name}</p>
                      <p className="text-white/35">{maskEmail(booking.email)}</p>
                    </td>
                    <td className="px-4 py-3 font-bold text-white/80">
                      {inr(booking.total)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] ${
                          cancelled
                            ? "border-ember/30 bg-ember/10 text-ember"
                            : booking.checkedInAt
                              ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                              : "border-gold/30 bg-gold/10 text-gold"
                        }`}
                      >
                        {cancelled
                          ? "Cancelled"
                          : booking.checkedInAt
                            ? "Checked in"
                            : "Confirmed"}
                      </span>
                      {booking.checkedInAt ? (
                        <p className="mt-1 text-[9px] text-white/30">
                          {formatDateTime(booking.checkedInAt)}
                        </p>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
              {!bookings.length ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-white/35">
                    <CalendarDays size={18} className="mx-auto mb-2 text-gold/60" />
                    No bookings yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {audit.length ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-panel/60 p-5">
          <h2 className="font-display text-lg font-extrabold">Recent activity</h2>
          <ul className="mt-4 space-y-2">
            {audit.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2 text-[11px] last:border-0"
              >
                <span>
                  <span className="font-bold text-white/80">
                    {entry.action}
                  </span>{" "}
                  <span className="text-white/50">{entry.detail}</span>
                </span>
                <span className="text-white/35">
                  {maskEmail(entry.actorEmail)} ·{" "}
                  {formatDateTime(entry.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-panel/60 p-4">
      <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-white/35">
        <span className="text-gold">{icon}</span>
        {label}
      </p>
      <p className="mt-1.5 font-display text-2xl font-extrabold">{value}</p>
    </div>
  );
}
