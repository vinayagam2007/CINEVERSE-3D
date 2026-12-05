import test from "node:test";
import assert from "node:assert/strict";
import { rateLimit } from "../lib/rate-limit";

test("allows requests up to the limit and then locks out", () => {
  const key = `test-${Math.random()}`;
  for (let i = 0; i < 3; i++) {
    const result = rateLimit(key, 3, 60_000);
    assert.equal(result.ok, true);
  }
  const blocked = rateLimit(key, 3, 60_000);
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.ok(blocked.retryAfter > 0);
});

test("separate keys have independent buckets", () => {
  const a = `a-${Math.random()}`;
  const b = `b-${Math.random()}`;
  rateLimit(a, 1, 60_000);
  rateLimit(a, 1, 60_000);
  assert.equal(rateLimit(b, 1, 60_000).ok, true);
});

test("expired windows reset", async () => {
  const key = `expire-${Math.random()}`;
  rateLimit(key, 1, 5);
  await new Promise((resolve) => setTimeout(resolve, 15));
  assert.equal(rateLimit(key, 1, 5).ok, true);
});
