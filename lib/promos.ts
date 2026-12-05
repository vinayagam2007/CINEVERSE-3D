export interface Promo {
  code: string;
  percent: number;
  label: string;
}

/** Demo promo codes; a real deployment would load these from the database. */
export const PROMOS: Promo[] = [
  { code: "CINEVERSE10", percent: 10, label: "10% off seats" },
  { code: "FIRSTSHOW", percent: 15, label: "15% off your first show" },
];

export function findPromo(code: string | undefined | null): Promo | null {
  if (!code) return null;
  const needle = code.trim().toUpperCase();
  return PROMOS.find((promo) => promo.code === needle) ?? null;
}

/** Discount only applies to the seat subtotal, never the convenience fee. */
export function discountFor(seatTotal: number, code: string | undefined | null): number {
  const promo = findPromo(code);
  if (!promo) return 0;
  return Math.round((seatTotal * promo.percent) / 100);
}

export function pointsFor(total: number): number {
  return Math.max(0, Math.floor(total / 100));
}
