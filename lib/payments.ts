import { randomUUID } from "crypto";
import type { PaymentRecord } from "./types";

export class PaymentConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentConfigError";
  }
}

/**
 * Payment seam. The demo provider settles instantly so the booking flow can be
 * exercised end-to-end. A real gateway (Razorpay/Stripe) belongs here: create
 * an order, verify its webhook server-side, then store the reference on the
 * booking. Never trust a client-supplied "paid" flag.
 */
export async function chargeBooking(input: {
  userId: string;
  showId: string;
  amount: number;
}): Promise<PaymentRecord> {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new PaymentConfigError("Invalid booking amount.");
  }

  const provider = (process.env.CINEVERSE_PAYMENT_PROVIDER ?? "demo")
    .trim()
    .toLowerCase();

  if (provider !== "demo") {
    throw new PaymentConfigError(
      `Payment provider "${provider}" is not wired up. Set CINEVERSE_PAYMENT_PROVIDER=demo or add gateway credentials.`,
    );
  }

  return {
    provider: "demo",
    reference: `DEMO-${randomUUID()}`,
    status: "paid",
  };
}
