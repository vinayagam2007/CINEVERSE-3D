import { createHash, randomBytes, randomUUID } from "crypto";
import {
  mkdir,
  readFile,
  rename,
  unlink,
  writeFile,
} from "fs/promises";
import path from "path";
import { MongoClient, type Collection } from "mongodb";
import { presoldSeatIds } from "./seatmap";
import { summariseRewards, type RewardsSummary } from "./rewards";
import type {
  AuditRecord,
  Booking,
  HoldRecord,
  InterestRecord,
  PasswordResetRecord,
  PublicUser,
  SessionRecord,
  UserRecord,
} from "./types";

const SESSION_DAYS = 30;
export const HOLD_MINUTES = 5;
const RESET_MINUTES = 30;
const AUDIT_LIMIT = 200;

/**
 * `CINEVERSE_DB_PATH` lets the QA scripts (and tests) point at a throwaway
 * file instead of the live store. Relative paths resolve from the project
 * root, matching `process.cwd()` in Next.js.
 */
export const DB_FILE = process.env.CINEVERSE_DB_PATH
  ? path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.CINEVERSE_DB_PATH)
  : path.join(process.cwd(), "data", "db.json");const DB_DIR = path.dirname(DB_FILE);

/* ----------------------- MongoDB Atlas backend -----------------------
 * When `MONGODB_URI` (or `CINEVERSE_MONGODB_URI`) is set, the whole store is
 * persisted as a single document in a MongoDB Atlas collection instead of a
 * JSON file. This is what makes a serverless/multi-instance host (e.g. Vercel)
 * share sessions/users/bookings across requests. `CINEVERSE_DB_PATH` JSON is
 * used only when no Mongo URI is configured.
 */
const MONGODB_URI =
  process.env.MONGODB_URI ?? process.env.CINEVERSE_MONGODB_URI ?? "";
const MONGODB_DB = process.env.MONGODB_DB ?? "cineverse";
const MONGODB_COLLECTION = process.env.MONGODB_COLLECTION ?? "store";
const STORE_DOC_ID = "cineverse";

type StoreDocument = Database & { _id: string };

let mongoPromise: Promise<MongoClient> | null = null;

function isMongoDbConfigured(): boolean {
  return MONGODB_URI.trim().length > 0;
}

async function getMongoCollection(): Promise<Collection<StoreDocument>> {
  if (!MONGODB_URI) throw new Error("MONGODB_URI is not set");
  mongoPromise ??= MongoClient.connect(MONGODB_URI);
  const client = await mongoPromise;
  return client
    .db(MONGODB_DB)
    .collection<StoreDocument>(MONGODB_COLLECTION);
}

interface Database {
  bookings: Booking[];
  users: UserRecord[];
  sessions: SessionRecord[];
  holds: HoldRecord[];
  interests: InterestRecord[];
  passwordResets: PasswordResetRecord[];
  audit: AuditRecord[];
}

export class DbCorruptError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DbCorruptError";
  }
}

function emptyDb(): Database {
  return {
    bookings: [],
    users: [],
    sessions: [],
    holds: [],
    interests: [],
    passwordResets: [],
    audit: [],
  };
}

function normalise(parsed: Partial<Database>): Database {
  return {
    bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
    users: Array.isArray(parsed.users) ? parsed.users : [],
    sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    holds: Array.isArray(parsed.holds) ? parsed.holds : [],
    interests: Array.isArray(parsed.interests) ? parsed.interests : [],
    passwordResets: Array.isArray(parsed.passwordResets)
      ? parsed.passwordResets
      : [],
    audit: Array.isArray(parsed.audit) ? parsed.audit : [],
  };
}

/**
 * Reads the JSON store. A missing file is a fresh database; a malformed file
 * is *never* treated as empty because the next write would erase every user
 * and booking. We keep a copy of the broken file and surface an error instead.
 */
async function readDb(): Promise<Database> {
  if (isMongoDbConfigured()) {
    const collection = await getMongoCollection();
    const doc = await collection.findOne({ _id: STORE_DOC_ID });
    return normalise((doc ?? {}) as Partial<Database>);
  }

  let raw: string;
  try {
    raw = await readFile(DB_FILE, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyDb();
    throw error;
  }

  const text = raw.replace(/^\uFEFF/, "");
  try {
    return normalise(JSON.parse(text) as Partial<Database>);
  } catch {
    const backup = `${DB_FILE}.corrupt-${Date.now()}.json`;
    await writeFile(backup, raw, "utf8").catch(() => undefined);
    throw new DbCorruptError(
      `The booking database could not be parsed. The original file was kept at ${backup}.`,
    );
  }
}

/**
 * Writes through a temporary file and renames it into place so a crash midway
 * cannot leave a half-written database. Falls back to a direct write on
 * platforms/filesystems where rename-over-existing is not allowed.
 */
async function writeDb(db: Database): Promise<void> {
  if (isMongoDbConfigured()) {
    const collection = await getMongoCollection();
    await collection.replaceOne(
      { _id: STORE_DOC_ID },
      { ...db },
      { upsert: true },
    );
    return;
  }

  await mkdir(DB_DIR, { recursive: true });
  const json = JSON.stringify(db, null, 2);
  const temp = `${DB_FILE}.tmp-${process.pid}-${Date.now()}`;
  await writeFile(temp, json, "utf8");
  try {
    await rename(temp, DB_FILE);
  } catch {
    await writeFile(DB_FILE, json, "utf8");
    await unlink(temp).catch(() => undefined);
  }
}

let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

function makeCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `CV3D-${code}`;
}

function confirmedBookings(db: Database, showId: string): Booking[] {
  return db.bookings.filter(
    (booking) =>
      booking.showId === showId && (booking.status ?? "confirmed") === "confirmed",
  );
}

function activeHolds(db: Database, showId: string): HoldRecord[] {
  const now = Date.now();
  return db.holds.filter(
    (hold) =>
      hold.showId === showId && new Date(hold.expiresAt).getTime() > now,
  );
}

function pruneHolds(db: Database): void {
  const now = Date.now();
  db.holds = db.holds.filter(
    (hold) => new Date(hold.expiresAt).getTime() > now,
  );
}

/** Drops expired sessions, expired holds and stale reset tokens in place. */
function pruneExpiredData(db: Database): {
  sessions: number;
  holds: number;
  passwordResets: number;
} {
  const now = Date.now();
  const sessionsBefore = db.sessions.length;
  const holdsBefore = db.holds.length;
  const resetsBefore = db.passwordResets.length;

  db.sessions = db.sessions.filter(
    (session) => new Date(session.expiresAt).getTime() > now,
  );
  db.holds = db.holds.filter(
    (hold) => new Date(hold.expiresAt).getTime() > now,
  );
  db.passwordResets = db.passwordResets.filter(
    (reset) =>
      !reset.usedAt && new Date(reset.expiresAt).getTime() > now,
  );

  return {
    sessions: sessionsBefore - db.sessions.length,
    holds: holdsBefore - db.holds.length,
    passwordResets: resetsBefore - db.passwordResets.length,
  };
}

function pushAudit(
  db: Database,
  input: { actorEmail: string; action: string; detail: string },
): void {
  db.audit.push({
    id: randomUUID(),
    actorEmail: input.actorEmail,
    action: input.action,
    detail: input.detail,
    createdAt: new Date().toISOString(),
  });
  if (db.audit.length > AUDIT_LIMIT) {
    db.audit = db.audit.slice(-AUDIT_LIMIT);
  }
}

export async function appendAudit(input: {
  actorEmail: string;
  action: string;
  detail: string;
}): Promise<void> {
  await enqueue(async () => {
    const db = await readDb();
    pushAudit(db, input);
    await writeDb(db);
  });
}

export async function getAuditLog(limit = 20): Promise<AuditRecord[]> {
  const db = await readDb();
  return [...db.audit]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, Math.max(1, Math.min(limit, AUDIT_LIMIT)));
}

export type NewBooking = Omit<Booking, "id" | "code" | "createdAt">;

/**
 * Atomic create: the conflict check and the insert happen inside the same
 * queued read-modify-write, so two simultaneous requests cannot book the same
 * seat. Derives occupied seats from confirmed bookings and the show's
 * deterministic pre-sold set.
 */
export async function createBookingChecked(
  input: NewBooking,
): Promise<{ booking: Booking } | { conflict: string[] }> {
  return enqueue(async () => {
    const db = await readDb();
    const occupied = new Set<string>([
      ...presoldSeatIds(input.showId),
      ...confirmedBookings(db, input.showId).flatMap((booking) =>
        booking.seats.map((seat) => seat.id),
      ),
    ]);

    const conflict = input.seats
      .map((seat) => seat.id)
      .filter((id) => occupied.has(id));
    if (conflict.length) return { conflict };

    const booking: Booking = {
      ...input,
      status: input.status ?? "confirmed",
      id: randomUUID(),
      code: makeCode(),
      createdAt: new Date().toISOString(),
    };
    db.bookings.push(booking);
    // The seats are now paid for; any temporary hold by this user is obsolete.
    db.holds = db.holds.filter(
      (hold) => !(hold.userId === input.userId && hold.showId === input.showId),
    );
    await writeDb(db);
    return { booking };
  });
}

export async function getBooking(id: string): Promise<Booking | null> {
  const db = await readDb();
  return db.bookings.find((booking) => booking.id === id) ?? null;
}

export async function getBookingsForShow(showId: string): Promise<Booking[]> {
  const db = await readDb();
  return confirmedBookings(db, showId);
}

export async function bookedSeatIds(showId: string): Promise<Set<string>> {
  const bookings = await getBookingsForShow(showId);
  return new Set(
    bookings.flatMap((booking) => booking.seats.map((seat) => seat.id)),
  );
}

/** Seats blocked by other people's unexpired holds (own hold excluded). */
export async function heldSeatIds(
  showId: string,
  excludeUserId?: string,
): Promise<Set<string>> {
  const db = await readDb();
  return new Set(
    activeHolds(db, showId)
      .filter((hold) => hold.userId !== excludeUserId)
      .flatMap((hold) => hold.seatIds),
  );
}

export async function getSeatAvailability(
  showId: string,
  userId: string,
): Promise<{ booked: string[]; held: string[] }> {
  const db = await readDb();
  return {
    booked: confirmedBookings(db, showId).flatMap((booking) =>
      booking.seats.map((seat) => seat.id),
    ),
    held: activeHolds(db, showId)
      .filter((hold) => hold.userId !== userId)
      .flatMap((hold) => hold.seatIds),
  };
}

export async function getBookingsForUser(userId: string): Promise<Booking[]> {
  const db = await readDb();
  return db.bookings
    .filter((booking) => booking.userId === userId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

/** Earned/redeemed points ledger for the signed-in customer. */
export async function getRewardsForUser(
  userId: string,
): Promise<RewardsSummary> {
  return summariseRewards(await getBookingsForUser(userId));
}

export async function getBookingsByIds(ids: string[]): Promise<Booking[]> {
  if (!ids.length) return [];
  const db = await readDb();
  const wanted = new Set(ids.slice(0, 40));
  return db.bookings
    .filter((booking) => wanted.has(booking.id))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function getAllBookings(): Promise<Booking[]> {
  const db = await readDb();
  return [...db.bookings].sort((a, b) =>
    a.createdAt < b.createdAt ? 1 : -1,
  );
}

export async function cancelBooking(
  id: string,
  userId: string,
): Promise<{ booking: Booking } | { error: string; status: number }> {
  return enqueue(async () => {
    const db = await readDb();
    const booking = db.bookings.find((item) => item.id === id);
    if (!booking || booking.userId !== userId) {
      return { error: "Booking not found.", status: 404 };
    }
    if ((booking.status ?? "confirmed") === "cancelled") {
      return { booking };
    }
    booking.status = "cancelled";
    booking.cancelledAt = new Date().toISOString();
    if (booking.payment) booking.payment.status = "refunded";
    await writeDb(db);
    return { booking };
  });
}

export async function checkInBooking(
  code: string,
  actorEmail = "system",
): Promise<{ booking: Booking } | { error: string; status: number }> {
  return enqueue(async () => {
    const db = await readDb();
    const needle = code.trim().toUpperCase();
    const booking = db.bookings.find(
      (item) => item.code.toUpperCase() === needle,
    );
    if (!booking) return { error: "No booking matches that code.", status: 404 };
    if ((booking.status ?? "confirmed") === "cancelled") {
      return { error: "That booking was cancelled.", status: 409 };
    }
    const firstScan = !booking.checkedInAt;
    booking.checkedInAt = booking.checkedInAt ?? new Date().toISOString();
    if (firstScan) {
      pushAudit(db, {
        actorEmail,
        action: "ticket.check-in",
        detail: `${booking.code} · ${booking.movieTitle} · ${booking.seats.length} seat(s)`,
      });
    }
    await writeDb(db);
    return { booking };
  });
}

/* ------------------------------- holds -------------------------------- */

export async function createSeatHold(
  userId: string,
  showId: string,
  seatIds: string[],
): Promise<{ hold: HoldRecord } | { conflict: string[] }> {
  return enqueue(async () => {
    const db = await readDb();
    pruneHolds(db);
    // Replace this user's previous hold for the show.
    db.holds = db.holds.filter(
      (hold) => !(hold.userId === userId && hold.showId === showId),
    );

    const blocked = new Set<string>([
      ...presoldSeatIds(showId),
      ...confirmedBookings(db, showId).flatMap((booking) =>
        booking.seats.map((seat) => seat.id),
      ),
      ...activeHolds(db, showId).flatMap((hold) => hold.seatIds),
    ]);
    const conflict = seatIds.filter((id) => blocked.has(id));
    if (conflict.length) {
      await writeDb(db);
      return { conflict };
    }

    const now = Date.now();
    const hold: HoldRecord = {
      id: randomUUID(),
      showId,
      userId,
      seatIds: [...new Set(seatIds)],
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + HOLD_MINUTES * 60 * 1000).toISOString(),
    };
    db.holds.push(hold);
    await writeDb(db);
    return { hold };
  });
}

export async function releaseSeatHold(
  userId: string,
  showId: string,
): Promise<void> {
  await enqueue(async () => {
    const db = await readDb();
    const next = db.holds.filter(
      (hold) => !(hold.userId === userId && hold.showId === showId),
    );
    if (next.length === db.holds.length) return;
    db.holds = next;
    await writeDb(db);
  });
}

/* ------------------------------- users -------------------------------- */

export type NewUser = Pick<
  UserRecord,
  "name" | "email" | "phone" | "passwordHash"
>;

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    createdAt: user.createdAt,
  };
}

export async function findUserByEmail(
  email: string,
): Promise<UserRecord | null> {
  const db = await readDb();
  const needle = email.trim().toLowerCase();
  return db.users.find((user) => user.email === needle) ?? null;
}

export async function findUserById(id: string): Promise<UserRecord | null> {
  const db = await readDb();
  return db.users.find((user) => user.id === id) ?? null;
}

/** Returns `null` when the email is already registered. */
export async function createUser(input: NewUser): Promise<UserRecord | null> {
  return enqueue(async () => {
    const db = await readDb();
    const email = input.email.trim().toLowerCase();
    if (db.users.some((user) => user.email === email)) return null;
    const user: UserRecord = {
      id: randomUUID(),
      name: input.name.trim(),
      email,
      phone: input.phone.trim(),
      passwordHash: input.passwordHash,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    await writeDb(db);
    return user;
  });
}

export async function updateUserProfile(
  userId: string,
  input: { name: string; phone: string },
): Promise<PublicUser | null> {
  return enqueue(async () => {
    const db = await readDb();
    const user = db.users.find((item) => item.id === userId);
    if (!user) return null;
    user.name = input.name.trim();
    user.phone = input.phone.trim();
    await writeDb(db);
    return toPublicUser(user);
  });
}

export async function updateUserPassword(
  userId: string,
  passwordHash: string,
): Promise<boolean> {
  return enqueue(async () => {
    const db = await readDb();
    const user = db.users.find((item) => item.id === userId);
    if (!user) return false;
    user.passwordHash = passwordHash;
    await writeDb(db);
    return true;
  });
}

/** Removes the account, its sessions, holds and personal bookings. */
export async function deleteUserAccount(userId: string): Promise<void> {
  await enqueue(async () => {
    const db = await readDb();
    db.users = db.users.filter((user) => user.id !== userId);
    db.sessions = db.sessions.filter((session) => session.userId !== userId);
    db.holds = db.holds.filter((hold) => hold.userId !== userId);
    db.bookings = db.bookings.filter((booking) => booking.userId !== userId);
    db.passwordResets = db.passwordResets.filter(
      (reset) => reset.userId !== userId,
    );
    db.interests = db.interests.filter(
      (interest) => interest.userId !== userId,
    );
    await writeDb(db);
  });
}

/* ------------------------------ interests ------------------------------ */

/** Coming-soon alert signup; idempotent per movie + email. */
export async function addInterest(input: {
  movieId: string;
  email: string;
  userId?: string;
}): Promise<InterestRecord> {
  return enqueue(async () => {
    const db = await readDb();
    const email = input.email.trim().toLowerCase();
    const existing = db.interests.find(
      (interest) =>
        interest.movieId === input.movieId && interest.email === email,
    );
    if (existing) return existing;

    const interest: InterestRecord = {
      id: randomUUID(),
      movieId: input.movieId,
      email,
      userId: input.userId,
      createdAt: new Date().toISOString(),
    };
    db.interests.push(interest);
    await writeDb(db);
    return interest;
  });
}

export async function countInterests(movieId: string): Promise<number> {
  const db = await readDb();
  return db.interests.filter((interest) => interest.movieId === movieId).length;
}

/* --------------------------- password resets --------------------------- */

function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Issues a single-use reset token. Returns the raw token once; only its hash is
 * persisted, and any older reset tokens for the same account are invalidated.
 */
export async function createPasswordReset(
  userId: string,
): Promise<{ token: string; expiresAt: string } | null> {
  return enqueue(async () => {
    const db = await readDb();
    const user = db.users.find((item) => item.id === userId);
    if (!user) return null;

    const token = randomBytes(32).toString("hex");
    const now = Date.now();
    const record: PasswordResetRecord = {
      id: randomUUID(),
      userId,
      tokenHash: hashResetToken(token),
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + RESET_MINUTES * 60_000).toISOString(),
    };
    db.passwordResets = db.passwordResets.filter(
      (reset) => reset.userId !== userId,
    );
    db.passwordResets.push(record);
    pruneExpiredData(db);
    await writeDb(db);
    return { token, expiresAt: record.expiresAt };
  });
}

/** Validates and burns a reset token, returning the account it belongs to. */
export async function consumePasswordReset(
  token: string,
): Promise<string | null> {
  if (!token) return null;
  return enqueue(async () => {
    const db = await readDb();
    const now = Date.now();
    const hash = hashResetToken(token);
    const record = db.passwordResets.find(
      (reset) =>
        reset.tokenHash === hash &&
        !reset.usedAt &&
        new Date(reset.expiresAt).getTime() > now,
    );
    if (!record) return null;

    record.usedAt = new Date().toISOString();
    // A used token must not be replayed; the password change invalidates the
    // rest of the account's tokens anyway.
    db.passwordResets = db.passwordResets.filter(
      (reset) => reset.id === record.id,
    );
    await writeDb(db);
    return record.userId;
  });
}

/* ------------------------------ maintenance ----------------------------- */

export async function pruneExpiredRecords(): Promise<{
  sessions: number;
  holds: number;
  passwordResets: number;
}> {
  return enqueue(async () => {
    const db = await readDb();
    const removed = pruneExpiredData(db);
    const changed =
      removed.sessions + removed.holds + removed.passwordResets > 0;
    if (changed) await writeDb(db);
    return removed;
  });
}

/* ------------------------------ sessions ------------------------------- */

export async function createSession(userId: string): Promise<SessionRecord> {
  return enqueue(async () => {
    const db = await readDb();
    pruneExpiredData(db);
    const now = Date.now();
    const session: SessionRecord = {
      token: randomBytes(32).toString("hex"),
      userId,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString(),
    };
    db.sessions.push(session);
    await writeDb(db);
    return session;
  });
}

export async function findSession(
  token: string,
): Promise<SessionRecord | null> {
  if (!token) return null;
  const db = await readDb();
  return db.sessions.find((session) => session.token === token) ?? null;
}

export async function deleteSession(token: string): Promise<void> {
  if (!token) return;
  await enqueue(async () => {
    const db = await readDb();
    const next = db.sessions.filter((session) => session.token !== token);
    if (next.length === db.sessions.length) return;
    db.sessions = next;
    await writeDb(db);
  });
}

export async function deleteUserSessions(
  userId: string,
  exceptToken?: string,
): Promise<void> {
  await enqueue(async () => {
    const db = await readDb();
    const next = db.sessions.filter(
      (session) =>
        session.userId !== userId ||
        (exceptToken !== undefined && session.token === exceptToken),
    );
    if (next.length === db.sessions.length) return;
    db.sessions = next;
    await writeDb(db);
  });
}

