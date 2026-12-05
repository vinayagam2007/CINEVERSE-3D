#!/usr/bin/env node
/**
 * Small database utility.
 *
 *   node scripts/db.mjs reset                 # wipe the live store
 *   node scripts/db.mjs reset data/audit.json # wipe a specific store
 *   node scripts/db.mjs prune                 # drop demo/audit noise only
 *
 * Writes UTF-8 without a BOM (the JSON reader is strict about it on Windows).
 */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const EMPTY = { bookings: [], users: [], sessions: [], holds: [], interests: [] };

const command = process.argv[2] ?? "reset";
const target = process.argv[3] ?? process.env.CINEVERSE_DB_PATH ?? "data/db.json";
const file = path.resolve(process.cwd(), target);

async function read() {
  try {
    const raw = (await readFile(file, "utf8")).replace(/^\uFEFF/, "");
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === "ENOENT") return structuredClone(EMPTY);
    throw error;
  }
}

async function write(db) {
  await mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.tmp-${process.pid}`;
  await writeFile(temp, JSON.stringify(db, null, 2), "utf8");
  await rename(temp, file);
}

function isDemo(email) {
  return (
    typeof email === "string" &&
    (email.startsWith("audit+") || email === "demo@cineverse.app")
  );
}

if (command === "reset") {
  await write(structuredClone(EMPTY));
  console.log(`Reset ${file}`);
} else if (command === "prune") {
  const db = await read();
  const demoUserIds = new Set(
    (db.users ?? []).filter((user) => isDemo(user.email)).map((user) => user.id),
  );
  db.users = (db.users ?? []).filter((user) => !isDemo(user.email));
  db.sessions = (db.sessions ?? []).filter(
    (session) => !demoUserIds.has(session.userId),
  );
  db.bookings = (db.bookings ?? []).filter(
    (booking) =>
      !isDemo(booking.email) && !demoUserIds.has(booking.userId ?? ""),
  );
  db.holds = (db.holds ?? []).filter(
    (hold) => !demoUserIds.has(hold.userId),
  );
  db.interests = (db.interests ?? []).filter(
    (interest) => !isDemo(interest.email),
  );
  await write(db);
  console.log(
    `Pruned ${file}: ${db.users.length} users, ${db.bookings.length} bookings`,
  );
} else {
  console.error(`Unknown command "${command}". Use reset or prune.`);
  process.exitCode = 1;
}
