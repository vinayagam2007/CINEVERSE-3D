import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildSeatLayout, presoldSeatIds } from "../lib/seatmap";
import { showsForMovie } from "../lib/shows";

const dir = mkdtempSync(path.join(tmpdir(), "cineverse-db-"));
process.env.CINEVERSE_DB_PATH = path.join(dir, "db.json");

// Imported lazily in `before` so the env var is set before the module reads it.
let db: typeof import("../lib/db");

const show = showsForMovie("neon-rift").at(-1)!;
if (!show) throw new Error("no scheduled show to test against");
const layout = buildSeatLayout(show.surcharge);
const presold = presoldSeatIds(show.id);
const openSeats = layout.filter((seat) => !presold.has(seat.id));

function bookingInput(
  userId: string,
  seats: typeof layout,
  overrides: Partial<Parameters<typeof import("../lib/db")["createBookingChecked"]>[0]> = {},
) {
  const seatTotal = seats.reduce((sum, seat) => sum + seat.price, 0);
  return {
    userId,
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
    seats: seats.map((seat) => ({
      id: seat.id,
      row: seat.row,
      number: seat.number,
      tier: seat.tier,
      price: seat.price,
    })),
    seatTotal,
    fee: seats.length * 30,
    total: seatTotal + seats.length * 30,
    payment: {
      provider: "demo",
      reference: `TEST-${Math.random().toString(36).slice(2, 8)}`,
      status: "paid" as const,
    },
    name: "DB Tester",
    email: "db@example.com",
    phone: "9876543210",
    ...overrides,
  };
}

let userId = "";
let secondUserId = "";
let code = "";
let bookingId = "";

before(async () => {
  db = await import("../lib/db");

  const user = await db.createUser({
    name: "DB Tester",
    email: "db@example.com",
    phone: "9876543210",
    passwordHash: "salt:hash",
  });
  assert.ok(user);
  userId = user.id;

  const second = await db.createUser({
    name: "Other Tester",
    email: "other@example.com",
    phone: "9000000000",
    passwordHash: "salt:hash",
  });
  assert.ok(second);
  secondUserId = second.id;
});

after(async () => {
  await rm(dir, { recursive: true, force: true });
});

test("email lookup and duplicate signup are guarded", async () => {
  const found = await db.findUserByEmail("DB@example.com");
  assert.equal(found?.id, userId);
  const duplicate = await db.createUser({
    name: "Clone",
    email: "db@example.com",
    phone: "9876543210",
    passwordHash: "salt:hash",
  });
  assert.equal(duplicate, null);
});

test("a booking insert is unique per seat", async () => {
  const seats = [openSeats[0]];
  const first = await db.createBookingChecked(bookingInput(userId, seats));
  assert.ok("booking" in first);
  if (!("booking" in first)) return;
  bookingId = first.booking.id;
  code = first.booking.code;

  const clash = await db.createBookingChecked(bookingInput(userId, seats));
  assert.deepEqual(clash, { conflict: [seats[0].id] });
});

test("booked seats are reported for the show", async () => {
  const ids = await db.bookedSeatIds(show.id);
  assert.ok(ids.has(openSeats[0].id));
  const mine = await db.getBookingsForUser(userId);
  assert.ok(mine.some((booking) => booking.id === bookingId));
});

test("seat holds block other users but not the owner", async () => {
  const seat = openSeats[1].id;
  const mine = await db.createSeatHold(userId, show.id, [seat]);
  assert.ok("hold" in mine);
  const clash = await db.createSeatHold(secondUserId, show.id, [seat]);
  assert.deepEqual(clash, { conflict: [seat] });
  const blocked = await db.heldSeatIds(show.id, userId);
  assert.deepEqual([...blocked], []);
  const other = await db.heldSeatIds(show.id, secondUserId);
  assert.ok(other.has(seat));

  await db.releaseSeatHold(userId, show.id);
  const retry = await db.createSeatHold(secondUserId, show.id, [seat]);
  assert.ok("hold" in retry);
  await db.releaseSeatHold(secondUserId, show.id);
});

test("cancelling frees the seat and marks the payment refunded", async () => {
  const result = await db.cancelBooking(bookingId, userId);
  assert.ok("booking" in result);
  if (!("booking" in result)) return;
  assert.equal(result.booking.status, "cancelled");
  assert.equal(result.booking.payment?.status, "refunded");

  const freed = await db.createBookingChecked(bookingInput(userId, [openSeats[0]]));
  assert.ok("booking" in freed);
});

test("check-in only works for a real, non-cancelled code", async () => {
  const missing = await db.checkInBooking("CV3D-NOPE00");
  assert.ok("error" in missing);
  const mine = await db.checkInBooking(code);
  assert.ok("error" in mine);
  assert.equal(mine.error, "That booking was cancelled.");

  const active = await db.getAllBookings();
  const live = active.find(
    (booking) => (booking.status ?? "confirmed") === "confirmed",
  );
  assert.ok(live);
  const checked = await db.checkInBooking(live.code);
  assert.ok("booking" in checked);
  if ("booking" in checked) assert.ok(checked.booking.checkedInAt);
});

test("deleting an account removes its bookings and sessions", async () => {
  await db.deleteUserAccount(userId);
  assert.equal(await db.findUserById(userId), null);
  const remaining = await db.getBookingsForUser(userId);
  assert.equal(remaining.length, 0);
});

test("corrupt JSON fails loudly instead of silently wiping data", async () => {
  await writeFile(db.DB_FILE, "{ not json", "utf8");
  await assert.rejects(() => db.getAllBookings(), db.DbCorruptError);
});
