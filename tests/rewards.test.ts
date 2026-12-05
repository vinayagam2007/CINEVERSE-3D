import test from "node:test";
import assert from "node:assert/strict";
import {
  maxRedeemablePoints,
  MIN_REDEEM_POINTS,
  resolveRedemption,
  summariseRewards,
} from "../lib/rewards";
import type { Booking } from "../lib/types";

function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: `b-${Math.random().toString(36).slice(2)}`,
    code: "CV3D-TEST01",
    showId: "s",
    movieId: "m",
    movieTitle: "Test",
    posterVariant: 0,
    accent: "#fff",
    accent2: "#000",
    date: "2026-12-04",
    time: "10:30 AM",
    format: "3D",
    screen: "Audi 01",
    seats: [],
    seatTotal: 1000,
    fee: 30,
    total: 1000,
    name: "T",
    email: "t@example.com",
    phone: "9876543210",
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

test("summariseRewards adds earned points and subtracts redeemed points", () => {
  const summary = summariseRewards([
    booking({ id: "a", pointsEarned: 10, total: 1000 }),
    booking({ id: "b", pointsEarned: 5, pointsRedeemed: 4, total: 500 }),
  ]);
  assert.equal(summary.earned, 15);
  assert.equal(summary.redeemed, 4);
  assert.equal(summary.balance, 11);
  assert.equal(summary.history.length, 3);
});

test("cancelled bookings neither earn nor spend points", () => {
  const summary = summariseRewards([
    booking({ id: "a", pointsEarned: 20, pointsRedeemed: 5, total: 2000 }),
    booking({ id: "c", pointsEarned: 99, status: "cancelled" }),
  ]);
  assert.equal(summary.earned, 20);
  assert.equal(summary.redeemed, 5);
  assert.equal(summary.balance, 15);
});

test("maxRedeemablePoints requires a minimum balance and cannot exceed payable", () => {
  assert.equal(maxRedeemablePoints(0, 500), 0);
  assert.equal(maxRedeemablePoints(MIN_REDEEM_POINTS - 1, 500), 0);
  assert.equal(maxRedeemablePoints(MIN_REDEEM_POINTS, 5), 5);
  assert.equal(maxRedeemablePoints(100, 500), 100);
});

test("resolveRedemption clamps to balance and payable", () => {
  assert.deepEqual(resolveRedemption(50, 20, 1000), { points: 20, discount: 20 });
  assert.deepEqual(resolveRedemption(50, 100, 30), { points: 30, discount: 30 });
  assert.deepEqual(resolveRedemption(-5, 100, 1000), { points: 0, discount: 0 });
  assert.deepEqual(resolveRedemption(Number.NaN, 100, 1000), { points: 0, discount: 0 });
  assert.deepEqual(resolveRedemption(9, 100, 1000), { points: 0, discount: 0 }); // below minimum
  assert.deepEqual(resolveRedemption(10.9, 100, 1000), { points: 10, discount: 10 });
});
