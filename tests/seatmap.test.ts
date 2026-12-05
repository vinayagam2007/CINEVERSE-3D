import test from "node:test";
import assert from "node:assert/strict";
import {
  AISLE_AFTER,
  SEATS_PER_ROW,
  SEAT_ROWS,
  TIER_PRICE,
  buildSeatLayout,
  presoldSeatIds,
  seatTotal,
  seatX,
} from "../lib/seatmap";

test("layout has one seat per row/column and unique ids", () => {
  const seats = buildSeatLayout(0);
  assert.equal(seats.length, SEAT_ROWS.length * SEATS_PER_ROW);
  assert.equal(new Set(seats.map((seat) => seat.id)).size, seats.length);
  assert.deepEqual(
    [...new Set(seats.map((seat) => seat.row))],
    SEAT_ROWS.map((row) => row.row),
  );
});

test("prices come from the tier plus the show surcharge", () => {
  const seats = buildSeatLayout(60);
  const recliner = seats.find((seat) => seat.row === "H" && seat.number === 1);
  assert.equal(recliner?.price, TIER_PRICE.Recliner + 60);
  assert.equal(seatTotal(seats.slice(0, 3)), seats.slice(0, 3).reduce((a, s) => a + s.price, 0));
});

test("seat x positions skip the aisles", () => {
  const gap = seatX(AISLE_AFTER[0] + 1) - seatX(AISLE_AFTER[0]);
  const normal = seatX(2) - seatX(1);
  assert.ok(gap > normal);
});

test("pre-sold seats are deterministic and inside the hall", () => {
  const a = presoldSeatIds("neon-rift--anna-nagar--2026-12-10--2030--3d");
  const b = presoldSeatIds("neon-rift--anna-nagar--2026-12-10--2030--3d");
  assert.deepEqual([...a].sort(), [...b].sort());
  assert.ok(a.size > 0);
  const valid = new Set(buildSeatLayout(0).map((seat) => seat.id));
  for (const id of a) assert.ok(valid.has(id));

  const c = presoldSeatIds("neon-rift--velachery--2026-12-10--2030--3d");
  assert.notDeepEqual([...a].sort(), [...c].sort());
});
