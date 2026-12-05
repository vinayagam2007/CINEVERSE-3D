import test from "node:test";
import assert from "node:assert/strict";
import { buildIcs, showStartUtc } from "../lib/calendar";
import type { Booking } from "../lib/types";

const booking: Booking = {
  id: "b1",
  code: "CV3D-ABC123",
  showId: "s",
  movieId: "neon-rift",
  movieTitle: "Neon Rift",
  posterVariant: 0,
  accent: "#fff",
  accent2: "#000",
  date: "2026-12-04",
  time: "10:30 AM",
  format: "3D",
  screen: "Audi 01 · RealD 3D",
  venue: "CINEVERSE Anna Nagar",
  seats: [{ id: "J4", row: "J", number: 4, tier: "Gold", price: 320 }],
  seatTotal: 320,
  fee: 30,
  total: 350,
  name: "Aravind",
  email: "a@example.com",
  phone: "9876543210",
  createdAt: new Date().toISOString(),
};

test("showStartUtc converts a Chennai showtime to UTC", () => {
  // 10:30 AM IST (UTC+05:30) == 05:00 UTC
  const start = showStartUtc("2026-12-04", "10:30 AM");
  assert.ok(start);
  assert.equal(start!.toISOString(), "2026-12-04T05:00:00.000Z");
});

test("PM and 24h time strings are parsed", () => {
  assert.equal(showStartUtc("2026-12-04", "8:30 PM")!.toISOString(), "2026-12-04T15:00:00.000Z");
  assert.equal(showStartUtc("2026-12-04", "22:45")!.toISOString(), "2026-12-04T17:15:00.000Z");
  assert.equal(showStartUtc("not-a-date", "10:30 AM"), null);
});

test("buildIcs emits a valid single-event calendar", () => {
  const ics = buildIcs(booking, { durationMinutes: 120, ticketUrl: "http://localhost:3000/ticket/b1" });
  assert.ok(ics);
  assert.match(ics!, /BEGIN:VCALENDAR/);
  assert.match(ics!, /BEGIN:VEVENT/);
  assert.match(ics!, /DTSTART:20261204T050000Z/);
  assert.match(ics!, /UID:b1@cineverse-3d/);
  assert.match(ics!, /SUMMARY:Neon Rift \(3D\)/);
  assert.match(ics!, /END:VCALENDAR/);
});
