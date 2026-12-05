import type { Booking } from "./types";
import { seatList } from "./utils";

/** India Standard Time is a fixed UTC+05:30 offset (no daylight saving). */
const IST_OFFSET_MINUTES = 5 * 60 + 30;

function parseClock(time: string): { hours: number; minutes: number } | null {
  const match = time.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return { hours, minutes };
}

/** UTC instant for a Chennai showtime stored as `date` + `time`. */
export function showStartUtc(date: string, time: string): Date | null {
  const day = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const clock = parseClock(time);
  if (!day || !clock) return null;

  const year = Number(day[1]);
  const month = Number(day[2]);
  const dateOfMonth = Number(day[3]);
  const utcMs =
    Date.UTC(year, month - 1, dateOfMonth, clock.hours, clock.minutes) -
    IST_OFFSET_MINUTES * 60_000;
  const result = new Date(utcMs);
  return Number.isNaN(result.getTime()) ? null : result;
}

function icsStamp(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function escapeIcs(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/**
 * Builds a single-event iCalendar file so customers can add a booking to
 * Google Calendar / Apple Calendar / Outlook without an integration.
 */
export function buildIcs(
  booking: Booking,
  options: { durationMinutes?: number; ticketUrl?: string } = {},
): string | null {
  const start = showStartUtc(booking.date, booking.time);
  if (!start) return null;

  const duration = Math.max(30, options.durationMinutes ?? 150);
  const end = new Date(start.getTime() + (duration + 20) * 60_000);
  const description = [
    `Booking ${booking.code}`,
    `Seats: ${seatList(booking.seats)}`,
    `Format: ${booking.format}`,
    `Screen: ${booking.screen}${booking.venue ? ` · ${booking.venue}` : ""}`,
    options.ticketUrl ? `Ticket: ${options.ticketUrl}` : "",
    "Demo booking — no real payment was taken.",
  ]
    .filter(Boolean)
    .join("\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CINEVERSE 3D//Booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${booking.id}@cineverse-3d`,
    `DTSTAMP:${icsStamp(new Date())}`,
    `DTSTART:${icsStamp(start)}`,
    `DTEND:${icsStamp(end)}`,
    `SUMMARY:${escapeIcs(`${booking.movieTitle} (${booking.format})`)}`,
    `LOCATION:${escapeIcs(
      `${booking.venue ? `${booking.venue} · ` : ""}${booking.screen}`,
    )}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
