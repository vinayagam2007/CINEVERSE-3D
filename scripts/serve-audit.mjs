#!/usr/bin/env node
/**
 * Starts the production server against a throwaway database so the Playwright
 * audit never touches real bookings.
 *
 *   npm run db:reset:audit && npm run start:audit
 *   npm run audit
 */
import { spawn } from "node:child_process";
import path from "node:path";

process.env.CINEVERSE_DB_PATH ??= "data/audit-db.json";
process.env.CINEVERSE_INSECURE_COOKIE ??= "1";

const nextBin = path.join(
  process.cwd(),
  "node_modules",
  "next",
  "dist",
  "bin",
  "next",
);

const port = process.env.PORT ?? "3000";
const child = spawn(process.execPath, [nextBin, "start", "-p", port], {
  stdio: "inherit",
  env: process.env,
});

function stop(signal) {
  child.kill(signal);
  process.exit(0);
}
process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop("SIGTERM"));
child.on("exit", (code) => process.exit(code ?? 0));
