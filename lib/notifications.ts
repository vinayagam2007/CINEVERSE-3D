import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import type { Booking, PublicUser } from "./types";
import { inr, seatList } from "./utils";

const OUTBOX_DIR = process.env.CINEVERSE_OUTBOX_DIR
  ? path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.CINEVERSE_OUTBOX_DIR)
  : path.join(process.cwd(), "data", "outbox");

export type NotificationKind =
  | "booking.confirmed"
  | "booking.cancelled"
  | "account.password-reset";

export interface NotificationPayload {
  id: string;
  kind: NotificationKind;
  to: string;
  subject: string;
  text: string;
  html: string;
  bookingId?: string;
  code?: string;
  createdAt: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function shell(options: {
  heading: string;
  intro: string;
  rows?: { label: string; value: string }[];
  cta?: { label: string; href: string };
  footnote?: string;
}): string {
  const rows = (options.rows ?? [])
    .map(
      (row) => `
      <tr>
        <td style="padding:7px 0;color:#7b7b96;font-size:12px;letter-spacing:.06em;text-transform:uppercase;">${escapeHtml(row.label)}</td>
        <td style="padding:7px 0;color:#14141f;font-size:14px;font-weight:700;text-align:right;">${escapeHtml(row.value)}</td>
      </tr>`,
    )
    .join("");

  const cta = options.cta
    ? `<a href="${escapeHtml(options.cta.href)}" style="display:inline-block;margin-top:22px;padding:12px 22px;border-radius:999px;background:#f6b73c;color:#08080f;font-weight:800;font-size:13px;text-decoration:none;">${escapeHtml(options.cta.label)}</a>`
    : "";

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f3f3f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e3e3ee;">
      <div style="padding:24px 26px;background:linear-gradient(135deg,#0b0b13,#1b1b2b);color:#ffffff;">
        <p style="margin:0;font-size:11px;letter-spacing:.32em;text-transform:uppercase;color:#f6b73c;font-weight:800;">CINEVERSE 3D</p>
        <h1 style="margin:10px 0 0;font-size:24px;line-height:1.2;">${escapeHtml(options.heading)}</h1>
      </div>
      <div style="padding:24px 26px;">
        <p style="margin:0 0 18px;color:#4a4a63;font-size:14px;line-height:1.6;">${escapeHtml(options.intro)}</p>
        ${rows ? `<table style="width:100%;border-collapse:collapse;border-top:1px solid #e9e9f2;border-bottom:1px solid #e9e9f2;">${rows}</table>` : ""}
        ${cta}
        <p style="margin:24px 0 0;color:#9a9ab0;font-size:11px;line-height:1.6;">${escapeHtml(options.footnote ?? "This is a demo booking. No real payment was taken.")}</p>
      </div>
    </div>
  </body>
</html>`;
}

function bookingRows(booking: Booking): { label: string; value: string }[] {
  return [
    { label: "Movie", value: `${booking.movieTitle} · ${booking.format}` },
    { label: "When", value: `${booking.date} · ${booking.time}` },
    { label: "Where", value: `${booking.venue ?? "CINEVERSE Chennai"} · ${booking.screen}` },
    { label: "Seats", value: seatList(booking.seats) },
    { label: "Total", value: inr(booking.total) },
    { label: "Booking code", value: booking.code },
  ];
}

function buildConfirmedPayload(
  booking: Booking,
  ticketUrl: string,
): NotificationPayload {
  const text = [
    `Hi ${booking.name.split(" ")[0]},`,
    "",
    "Your CINEVERSE booking is confirmed.",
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
    id: randomUUID(),
    kind: "booking.confirmed",
    to: booking.email,
    subject: `Your CINEVERSE ticket ${booking.code}`,
    text,
    html: shell({
      heading: "You're going to the movies.",
      intro: `Hi ${booking.name.split(" ")[0]}, your seats are locked. Show the QR ticket at the gate — no printout needed.`,
      rows: bookingRows(booking),
      cta: { label: "Open e-ticket", href: ticketUrl },
    }),
    bookingId: booking.id,
    code: booking.code,
    createdAt: new Date().toISOString(),
  };
}

function buildCancelledPayload(
  booking: Booking,
  ticketUrl: string,
): NotificationPayload {
  const text = [
    `Hi ${booking.name.split(" ")[0]},`,
    "",
    `Your CINEVERSE booking ${booking.code} has been cancelled and the demo payment refunded.`,
    `${booking.movieTitle} — ${booking.date} · ${booking.time}`,
    `Seats released: ${seatList(booking.seats)}`,
    "",
    `Details: ${ticketUrl}`,
    "",
    "You can book another show any time.",
  ].join("\n");

  return {
    id: randomUUID(),
    kind: "booking.cancelled",
    to: booking.email,
    subject: `Cancelled: CINEVERSE booking ${booking.code}`,
    text,
    html: shell({
      heading: "Booking cancelled.",
      intro: `Your booking ${booking.code} has been cancelled and the demo payment refunded. The seats are back on sale.`,
      rows: bookingRows(booking),
      cta: { label: "View booking", href: ticketUrl },
      footnote: "If you did not request this cancellation, contact the box office.",
    }),
    bookingId: booking.id,
    code: booking.code,
    createdAt: new Date().toISOString(),
  };
}

function buildPasswordResetPayload(
  user: PublicUser,
  resetUrl: string,
): NotificationPayload {
  const text = [
    `Hi ${user.name.split(" ")[0]},`,
    "",
    "We received a request to reset your CINEVERSE password.",
    `Reset it here (valid for 30 minutes): ${resetUrl}`,
    "",
    "If you did not request this, you can ignore this email — your password will not change.",
  ].join("\n");

  return {
    id: randomUUID(),
    kind: "account.password-reset",
    to: user.email,
    subject: "Reset your CINEVERSE password",
    text,
    html: shell({
      heading: "Reset your password.",
      intro: `Hi ${user.name.split(" ")[0]}, we received a request to reset your CINEVERSE password. This link is valid for 30 minutes and can be used once.`,
      cta: { label: "Choose a new password", href: resetUrl },
      footnote:
        "If you did not request this, ignore this email — your password will not change.",
    }),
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
      html: payload.html,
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
    body: JSON.stringify({ type: payload.kind, payload }),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Notification webhook responded ${response.status}`);
  }
}

/**
 * Always records the notification in `data/outbox` (so the demo has a visible
 * log) and delivers it through Resend and/or a webhook when configured.
 * Delivery failures are logged but never break the underlying action.
 */
async function deliver(payload: NotificationPayload): Promise<void> {
  try {
    await mkdir(OUTBOX_DIR, { recursive: true });
    await writeFile(
      path.join(OUTBOX_DIR, `${payload.kind}-${payload.id}.json`),
      JSON.stringify(payload, null, 2),
      "utf8",
    );
  } catch (error) {
    console.error("[notifications] could not write outbox entry", error);
  }

  if (!process.env.RESEND_API_KEY && !process.env.CINEVERSE_NOTIFICATION_WEBHOOK) {
    if (payload.kind === "account.password-reset") {
      console.info(
        "[notifications] no mail provider configured; password reset link:",
        payload.text.match(/https?:\/\/\S+/)?.[0] ?? "(see outbox)",
      );
    }
  }

  for (const attempt of [1, 2]) {
    const deliveries = await Promise.allSettled([
      sendWithResend(payload),
      sendWebhook(payload),
    ]);
    const failed = deliveries.filter(
      (delivery): delivery is PromiseRejectedResult =>
        delivery.status === "rejected",
    );
    if (!failed.length) return;

    for (const failure of failed) {
      console.error(
        `[notifications] delivery attempt ${attempt} failed`,
        failure.reason,
      );
    }
    if (attempt === 1) {
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
}

export async function notifyBookingConfirmed(
  booking: Booking,
  origin: string,
): Promise<void> {
  const ticketUrl = `${origin.replace(/\/$/, "")}/ticket/${booking.id}`;
  await deliver(buildConfirmedPayload(booking, ticketUrl));
}

export async function notifyBookingCancelled(
  booking: Booking,
  origin: string,
): Promise<void> {
  const ticketUrl = `${origin.replace(/\/$/, "")}/ticket/${booking.id}`;
  await deliver(buildCancelledPayload(booking, ticketUrl));
}

export async function notifyPasswordReset(
  user: PublicUser,
  resetUrl: string,
): Promise<void> {
  await deliver(buildPasswordResetPayload(user, resetUrl));
}
