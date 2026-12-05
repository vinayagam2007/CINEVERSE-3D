import { createHmac, timingSafeEqual } from "crypto";

export const TICKET_QR_PREFIX = "CINEVERSE3D";
const QR_VERSION = "1";

/**
 * The QR payload is a signed, compact representation of the booking code:
 *
 *   CINEVERSE3D|1|CV3D-ABC123|<hmac>
 *
 * The HMAC stops a forged QR (or a doctored photo of a valid one) from passing
 * the gate. Typing the human-readable code still works as a fallback, and
 * unsigned legacy payloads are accepted as if they were typed.
 */
function ticketSecret(): string {
  const configured = process.env.CINEVERSE_TICKET_SECRET?.trim();
  if (configured) return configured;
  // Deterministic demo secret so QR codes remain valid across restarts. Set
  // CINEVERSE_TICKET_SECRET to a long random value before a real deployment.
  return "cineverse-3d-demo-ticket-secret-change-me";
}

function signatureFor(code: string): string {
  return createHmac("sha256", ticketSecret())
    .update(code.trim().toUpperCase())
    .digest("hex")
    .slice(0, 32);
}

export function ticketQrPayload(code: string): string {
  const normalised = code.trim().toUpperCase();
  return `${TICKET_QR_PREFIX}|${QR_VERSION}|${normalised}|${signatureFor(normalised)}`;
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Resolves whatever the scanner or box-office input produced into a booking
 * code. Returns `null` when a signed payload has a bad signature. Raw codes
 * (manual entry) pass through and are checked against the database later.
 */
export function ticketCodeFromScan(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;

  if (raw.startsWith(`${TICKET_QR_PREFIX}|`)) {
    const parts = raw.split("|");
    // Current signed payload: prefix | version | code | signature
    if (parts.length === 4 && parts[1] === QR_VERSION) {
      const code = parts[2]?.trim().toUpperCase() ?? "";
      const signature = parts[3]?.trim().toLowerCase() ?? "";
      if (!code || !signature) return null;
      return safeEqual(signature, signatureFor(code)) ? code : null;
    }
    // Legacy unsigned payload: prefix | code | movie | ...
    const legacyCode = parts[1]?.trim().toUpperCase() ?? "";
    return legacyCode || null;
  }

  return raw.toUpperCase();
}

export function isValidTicketSignature(input: string): boolean {
  return (
    input.startsWith(`${TICKET_QR_PREFIX}|`) &&
    ticketCodeFromScan(input) !== null
  );
}
