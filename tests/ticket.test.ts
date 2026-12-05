import test from "node:test";
import assert from "node:assert/strict";
import {
  ticketCodeFromScan,
  ticketQrPayload,
  TICKET_QR_PREFIX,
} from "../lib/ticket";

test("a generated QR payload round-trips to its code", () => {
  const payload = ticketQrPayload("cv3d-abc123");
  assert.ok(payload.startsWith(`${TICKET_QR_PREFIX}|1|CV3D-ABC123|`));
  assert.equal(ticketCodeFromScan(payload), "CV3D-ABC123");
});

test("tampering with a signed payload invalidates it", () => {
  const payload = ticketQrPayload("CV3D-ABC123");
  const parts = payload.split("|");
  parts[2] = "CV3D-EVIL99";
  assert.equal(ticketCodeFromScan(parts.join("|")), null);

  const sigTampered = payload.split("|");
  sigTampered[3] = sigTampered[3]!.slice(0, -1) + (sigTampered[3]!.endsWith("0") ? "1" : "0");
  assert.equal(ticketCodeFromScan(sigTampered.join("|")), null);
});

test("a raw typed code passes through as an uppercase code", () => {
  assert.equal(ticketCodeFromScan("cv3d-abc123"), "CV3D-ABC123");
  assert.equal(ticketCodeFromScan("  CV3D-ABC123 "), "CV3D-ABC123");
  assert.equal(ticketCodeFromScan(""), null);
});

test("legacy unsigned QR payloads still expose their code", () => {
  const legacy = `${TICKET_QR_PREFIX}|CV3D-ABC123|Neon Rift|2026-12-04 10:30 AM|J4,J5|510`;
  assert.equal(ticketCodeFromScan(legacy), "CV3D-ABC123");
});
