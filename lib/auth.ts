import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "crypto";
import { cookies } from "next/headers";
import {
  createSession,
  deleteSession,
  findSession,
  findUserById,
  toPublicUser,
} from "./db";
import type { PublicUser } from "./types";

export const SESSION_COOKIE = "cineverse_session";
export const SESSION_MAX_AGE = 30 * 24 * 60 * 60;
export const DEMO_EMAIL = "demo@cineverse.app";
export const DEMO_PASSWORD = "cineverse-demo";

/** Set `CINEVERSE_DEMO_ENABLED=0` to disable the shared demo account. */
export function isDemoEnabled(): boolean {
  return process.env.CINEVERSE_DEMO_ENABLED !== "0";
}

/**
 * Plain-http local builds need `secure: false`; real deployments should leave
 * the default (secure in production). Set `CINEVERSE_INSECURE_COOKIE=1` only
 * when running `next start` over http on localhost.
 */
function cookieIsSecure(): boolean {
  if (process.env.CINEVERSE_INSECURE_COOKIE === "1") return false;
  return process.env.NODE_ENV === "production";
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  try {
    const expected = Buffer.from(hash, "hex");
    const actual = scryptSync(password, salt, expected.length);
    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    );
  } catch {
    return false;
  }
}

export async function startSession(userId: string): Promise<void> {
  const session = await createSession(userId);
  const store = await cookies();
  store.set(SESSION_COOKIE, session.token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
    secure: cookieIsSecure(),
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(token);
  store.delete(SESSION_COOKIE);
}

export async function getSessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const token = await getSessionToken();
  if (!token) return null;

  const session = await findSession(token);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    await deleteSession(token);
    return null;
  }

  const user = await findUserById(session.userId);
  return user ? toPublicUser(user) : null;
}

/** Admin access is configured by email; empty means the admin area is off. */
export function isAdminEmail(email: string | undefined): boolean {
  if (!email) return false;
  const allow = (process.env.CINEVERSE_ADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return allow.includes(email.trim().toLowerCase());
}
