import type { SeatTier } from "./types";

export const SEAT_ROWS: { row: string; tier: SeatTier }[] = [
  { row: "A", tier: "Silver" },
  { row: "B", tier: "Silver" },
  { row: "C", tier: "Silver" },
  { row: "D", tier: "Gold" },
  { row: "E", tier: "Gold" },
  { row: "F", tier: "Gold" },
  { row: "G", tier: "Gold" },
  { row: "H", tier: "Recliner" },
  { row: "I", tier: "Recliner" },
  { row: "J", tier: "Recliner" },
];

export const SEATS_PER_ROW = 16;
export const AISLE_AFTER = [4, 12];
export const SEAT_WIDTH = 0.94;
export const AISLE_GAP = 0.9;
export const ROW_GAP = 1.08;

export const TIER_PRICE: Record<SeatTier, number> = {
  Silver: 190,
  Gold: 260,
  Recliner: 420,
};

export const TIER_COLOR: Record<SeatTier, string> = {
  Silver: "#59627a",
  Gold: "#8a7448",
  Recliner: "#71597c",
};

export interface SeatLayout {
  id: string;
  row: string;
  number: number;
  tier: SeatTier;
  price: number;
  x: number;
  y: number;
  z: number;
}

const ROW_WIDTH = SEATS_PER_ROW * SEAT_WIDTH + (AISLE_AFTER.length * AISLE_GAP);
const START_X = -(ROW_WIDTH / 2) + SEAT_WIDTH / 2;

export function seatX(number: number): number {
  let x = START_X;
  for (let n = 1; n < number; n++) {
    x += SEAT_WIDTH;
    if (AISLE_AFTER.includes(n)) x += AISLE_GAP;
  }
  return x;
}

export function rowZ(rowIndex: number): number {
  return -2.4 + rowIndex * ROW_GAP;
}

export function seatY(rowIndex: number): number {
  return rowIndex * 0.12;
}

export function buildSeatLayout(surcharge: number): SeatLayout[] {
  const seats: SeatLayout[] = [];
  SEAT_ROWS.forEach(({ row, tier }, rowIndex) => {
    for (let number = 1; number <= SEATS_PER_ROW; number++) {
      seats.push({
        id: `${row}${number}`,
        row,
        number,
        tier,
        price: TIER_PRICE[tier] + surcharge,
        x: seatX(number),
        y: seatY(rowIndex),
        z: rowZ(rowIndex),
      });
    }
  });
  return seats;
}

function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic "already sold" seats so every show looks like a real
 * auditorium. The same show always produces the same occupied seats.
 */
export function presoldSeatIds(showId: string): Set<string> {
  const rand = mulberry32(hashString(showId));
  const sold = new Set<string>();

  SEAT_ROWS.forEach(({ row }) => {
    const blockCount = rand() < 0.62 ? 1 + Math.floor(rand() * 2) : 0;
    for (let block = 0; block < blockCount; block++) {
      const length = 1 + Math.floor(rand() * 4);
      const start = 1 + Math.floor(rand() * (SEATS_PER_ROW - length));
      for (let n = start; n < start + length; n++) {
        sold.add(`${row}${n}`);
      }
    }
    if (rand() < 0.28) {
      sold.add(`${row}${1 + Math.floor(rand() * SEATS_PER_ROW)}`);
    }
  });

  return sold;
}

export function seatTotal(seats: { price: number }[]): number {
  return seats.reduce((sum, seat) => sum + seat.price, 0);
}
