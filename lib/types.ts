export type SeatTier = "Silver" | "Gold" | "Recliner";

export type ShowFormat = "2D" | "3D" | "IMAX 3D";

export type BookingStatus = "confirmed" | "cancelled";

export interface BookingSeat {
  id: string;
  row: string;
  number: number;
  tier: SeatTier;
  price: number;
}

export interface PaymentRecord {
  provider: string;
  reference: string;
  status: "paid" | "refunded";
}

export interface Booking {
  id: string;
  code: string;
  showId: string;
  movieId: string;
  movieTitle: string;
  posterVariant: number;
  accent: string;
  accent2: string;
  date: string;
  time: string;
  format: ShowFormat;
  screen: string;
  venue?: string;
  seats: BookingSeat[];
  seatTotal: number;
  fee: number;
  discount?: number;
  promoCode?: string;
  pointsEarned?: number;
  total: number;
  name: string;
  email: string;
  phone: string;
  userId?: string;
  status?: BookingStatus;
  payment?: PaymentRecord;
  cancelledAt?: string;
  checkedInAt?: string;
  createdAt: string;
}

export interface HoldRecord {
  id: string;
  showId: string;
  userId: string;
  seatIds: string[];
  createdAt: string;
  expiresAt: string;
}

export interface InterestRecord {
  id: string;
  movieId: string;
  email: string;
  userId?: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
}

export interface UserRecord extends PublicUser {
  passwordHash: string;
}

export interface SessionRecord {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}
