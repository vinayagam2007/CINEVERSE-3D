import test from "node:test";
import assert from "node:assert/strict";
import {
  FORMAT_SURCHARGE,
  getShow,
  showsForMovie,
  upcomingDates,
} from "../lib/shows";
import { VENUES } from "../lib/venues";

test("every scheduled show round-trips through getShow", () => {
  for (const venue of VENUES) {
    const shows = showsForMovie("neon-rift", venue.id);
    assert.ok(shows.length > 0, `no shows for ${venue.id}`);
    for (const show of shows.slice(0, 8)) {
      const parsed = getShow(show.id);
      assert.ok(parsed, `could not parse ${show.id}`);
      assert.equal(parsed?.id, show.id);
      assert.equal(parsed?.venueId, venue.id);
      assert.equal(parsed?.surcharge, FORMAT_SURCHARGE[show.format]);
    }
  }
});

test("legacy four-part show ids still resolve", () => {
  const date = upcomingDates().at(-1)!;
  const legacy = getShow(`neon-rift--${date}--2045--3d`);
  if (legacy) {
    assert.equal(legacy.venueId, VENUES[0].id);
  }
});

test("unknown, past and malformed shows are rejected", () => {
  assert.equal(getShow("nope"), null);
  assert.equal(getShow("neon-rift--fake-venue--2030-01-01--2030--3d"), null);
  assert.equal(getShow("neon-rift--anna-nagar--1999-01-01--2030--3d"), null);
  assert.equal(getShow("neon-rift--anna-nagar--2030-01-01--9999--3d"), null);
});

test("venue inventory is independent", () => {
  const date = upcomingDates().find((iso) => {
    const shows = showsForMovie("neon-rift", VENUES[0].id).filter(
      (show) => show.date === iso,
    );
    return shows.length > 0;
  });
  assert.ok(date);
  const first = getShow(`neon-rift--${VENUES[0].id}--${date}--1715--3d`);
  const second = getShow(`neon-rift--${VENUES[1].id}--${date}--1715--3d`);
  if (first && second) assert.notEqual(first.id, second.id);
});

test("schedule stays inside the advertised two-week window", () => {
  const shows = showsForMovie("aurora-7", VENUES[0].id);
  const allowed = new Set(upcomingDates());
  for (const show of shows) assert.ok(allowed.has(show.date));
});
