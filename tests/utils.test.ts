import test from "node:test";
import assert from "node:assert/strict";
import { inr, isValidEmail, isValidPhone, seatList } from "../lib/utils";

test("email validation", () => {
  assert.ok(isValidEmail("vinay@example.com"));
  assert.ok(isValidEmail("a.b+c@movie.co.in"));
  assert.ok(!isValidEmail("not-an-email"));
  assert.ok(!isValidEmail("a@b"));
  assert.ok(!isValidEmail("a b@example.com"));
});

test("Indian mobile validation", () => {
  assert.ok(isValidPhone("9876543210"));
  assert.ok(isValidPhone("+91 98765 43210"));
  assert.ok(!isValidPhone("12345"));
  assert.ok(!isValidPhone("abcdefghij"));
});

test("formatting helpers", () => {
  assert.equal(inr(1250), "₹1,250");
  assert.equal(seatList([{ id: "A1" }, { id: "B2" }]), "A1, B2");
});
