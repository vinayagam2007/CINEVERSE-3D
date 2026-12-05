import { mkdir, writeFile } from "fs/promises";
import path from "path";
import type { Booking } from "./types";
import { inr, seatList } from "./utils";

const OUTBOX_DIR = process.env.CINEVERSE_OUTBOX_DIR
  ? path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.CINEVERSE_OUTBOX_DIR)
  : path.join(process.cwd(), "data", "outbox");

export interface NotificationPayload {
  to: string;
  subject: string;
  text: string;
  bookingId: string;
  code: string;
  createdAt: string;
}

function buildPayload(booking: Booking, ticketUrl: string): NotificationPayload {
  const text = [
    `Hi ${booking.name.split(" ")[0]},`,
    "",
    `Your CINEVERSE booking is confirmed.`,
    `${booking.movieTitle} — ${booking.format}`,
    `${booking.date} · ${booking.time} · ${booking.screen}`,
    `Seats: ${seatList(booking.seats)}`,
    `Total paid: ${inr(booking.total)}`,
    `Booking code: ${booking.code}`,
    "",
    `Ticket: ${ticketUrl}`,
    "",
    "This is a demo booking. No real payment was taken.",
  ].join("\n");

  return {
    to: booking.email,
    subject: `Your CINEVERSE ticket ${booking.code}`,
    text,
    bookingId: booking.id,
    code: booking.code,
    createdAt: new Date().toISOString(),
  };
}

async function sendWithResend(payload: NotificationPayload): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from:
        process.env.CINEVERSE_EMAIL_FROM ??
        "CINEVERSE 3D <onboarding@resend.dev>",
      to: [payload.to],
      subject: payload.subject,
      text: payload.text,
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Resend responded ${response.status}`);
  }
}

async function sendWebhook(payload: NotificationPayload): Promise<void> {
  const url = process.env.CINEVERSE_NOTIFICATION_WEBHOOK;
  if (!url) return;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "booking.confirmed", payload }),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Notification webhook responded ${response.status}`);
  }
}

/**
 * Records every confirmation in `data/outbox` (useful for the demo and for
 * debugging) and delivers it through Resend and/or a webhook when configured.
 * Delivery failures are logged but never break a successful booking.
 */
export async function notifyBookingConfirmed(
  booking: Booking,
  origin: string,
): Promise<void> {
  const ticketUrl = `${origin.replace(/\/$/, "")}/ticket/${booking.id}`;
  const payload = buildPayload(booking, ticketUrl);

  try {
    await mkdir(OUTBOX_DIR, { recursive: true });
    await writeFile(
      path.join(OUTBOX_DIR, `${booking.id}.json`),
      JSON.stringify(payload, null, 2),
      "utf8",
    );
  } catch (error) {
    console.error("[notifications] could not write outbox entry", error);
  }

  const deliveries = await Promise.allSettled([
    sendWithResend(payload),
    sendWebhook(payload),
  ]);
  for (const delivery of deliveries) {
    if (delivery.status === "rejected") {
      console.error("[notifications] delivery failed", delivery.reason);
    }
  }
}
