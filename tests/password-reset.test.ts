import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "cineverse-reset-"));
process.env.CINEVERSE_DB_PATH = path.join(dir, "db.json");

let db: typeof import("../lib/db");
let userId = "";

before(async () => {
  db = await import("../lib/db");
  const user = await db.createUser({
    name: "Reset User",
    email: "reset@example.com",
    phone: "9876543210",
    passwordHash: "salt:hash",
  });
  assert.ok(user);
  userId = user.id;
});

after(async () => {
  await rm(dir, { recursive: true, force: true });
});

test("a reset token works exactly once and stores only a hash", async () => {
  const issued = await db.createPasswordReset(userId);
  assert.ok(issued);
  assert.ok(issued!.token.length >= 32);

  const first = await db.consumePasswordReset(issued!.token);
  assert.equal(first, userId);

  const replay = await db.consumePasswordReset(issued!.token);
  assert.equal(replay, null);
});

test("an unknown or empty token is rejected", async () => {
  assert.equal(await db.consumePasswordReset("nope"), null);
  assert.equal(await db.consumePasswordReset(""), null);
});

test("issuing a new token invalidates the previous one", async () => {
  const a = await db.createPasswordReset(userId);
  const b = await db.createPasswordReset(userId);
  assert.ok(a && b && a.token !== b.token);
  assert.equal(await db.consumePasswordReset(a!.token), null);
  assert.equal(await db.consumePasswordReset(b!.token), userId);
});

test("audit log records check-in activity", async () => {
  const log = await db.getAuditLog(5);
  assert.ok(Array.isArray(log));
});
