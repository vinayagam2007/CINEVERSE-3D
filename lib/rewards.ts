import type { Booking } from "./types";

/**
 * Demo loyalty programme.
 *
 * 1 reward point = ₹1 of seat value. Points are earned at roughly 1 point per
 * ₹100 spent (see `pointsFor` in `lib/promos.ts`) and can be redeemed at
 * checkout once enough have accumulated. Cancelled bookings neither earn nor
 * spend points, so a refund restores the balance automatically.
 */
export const POINT_VALUE_INR = 1;
export const MIN_REDEEM_POINTS = 10;

export type RewardEntryKind = "earned" | "redeemed";

export interface RewardEntry {
  id: string;
  bookingId: string;
  title: string;
  date: string;
  createdAt: string;
  points: number;
  kind: RewardEntryKind;
}

export interface RewardsSummary {
  balance: number;
  earned: number;
  redeemed: number;
  history: RewardEntry[];
}

export function isRedeemableBooking(booking: Booking): boolean {
  return (booking.status ?? "confirmed") === "confirmed";
}

/** Builds a balance and ledger from a user's bookings. */
export function summariseRewards(bookings: Booking[]): RewardsSummary {
  let earned = 0;
  let redeemed = 0;
  const history: RewardEntry[] = [];

  for (const booking of bookings) {
    if (!isRedeemableBooking(booking)) continue;
    const createdAt = booking.createdAt;
    const base = {
      bookingId: booking.id,
      title: booking.movieTitle,
      date: booking.date,
      createdAt,
    };

    const earnedPoints = Math.max(0, booking.pointsEarned ?? 0);
    if (earnedPoints > 0) {
      earned += earnedPoints;
      history.push({
        ...base,
        id: `${booking.id}:earned`,
        points: earnedPoints,
        kind: "earned",
      });
    }

    const spentPoints = Math.max(0, booking.pointsRedeemed ?? 0);
    if (spentPoints > 0) {
      redeemed += spentPoints;
      history.push({
        ...base,
        id: `${booking.id}:redeemed`,
        points: spentPoints,
        kind: "redeemed",
      });
    }
  }

  history.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return {
    balance: Math.max(0, earned - redeemed),
    earned,
    redeemed,
    history,
  };
}

/** Highest number of points the customer can put toward this bill. */
export function maxRedeemablePoints(balance: number, payable: number): number {
  const safeBalance = Math.max(0, Math.floor(balance));
  const safePayable = Math.max(0, Math.floor(payable));
  if (safeBalance < MIN_REDEEM_POINTS) return 0;
  return Math.min(safeBalance, safePayable);
}

export interface Redemption {
  points: number;
  discount: number;
}

/**
 * Validates a requested redemption against the live balance and the amount
 * still payable. Returns the points actually applied and their rupee value.
 */
export function resolveRedemption(
  requested: number,
  balance: number,
  payable: number,
): Redemption {
  const wanted = Number.isFinite(requested)
    ? Math.max(0, Math.floor(requested))
    : 0;
  if (wanted < MIN_REDEEM_POINTS) return { points: 0, discount: 0 };

  const allowed = maxRedeemablePoints(balance, payable);
  const points = Math.min(wanted, allowed);
  return {
    points,
    discount: points * POINT_VALUE_INR,
  };
}
