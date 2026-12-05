#!/usr/bin/env node
/**
 * Lightweight HTTP smoke test. Assumes a production server is already running
 * (see CI). No browser required. BASE_URL overrides http://localhost:3000.
 */
const base = (process.env.BASE_URL ?? `http://localhost:${process.env.PORT ?? 3000}`).replace(/\/$/, "");

const checks = [
  { path: "/login", status: 200, includes: "CINEVERSE" },
  { path: "/offline", status: 200 },
  { path: "/robots.txt", status: 200, includes: "Sitemap" },
  { path: "/sitemap.xml", status: 200, includes: "<urlset" },
  { path: "/manifest.webmanifest", status: 200, includes: "CINEVERSE" },
  { path: "/api/auth/me", status: 401 },
  { path: "/api/seats", status: 401 },
];

async function main() {
  let failed = 0;

  for (const check of checks) {
    const url = `${base}${check.path}`;
    try {
      const response = await fetch(url, {
        headers: { accept: "application/json, text/plain, */*" },
        redirect: "manual",
      });
      const body = await response.text();

      const statusOk = response.status === check.status;
      const bodyOk = check.includes ? body.includes(check.includes) : true;

      if (statusOk && bodyOk) {
        console.log(`ok   ${check.path} -> ${response.status}`);
      } else {
        failed += 1;
        console.error(
          `FAIL ${check.path} -> ${response.status} (wanted ${check.status}` +
            `${check.includes ? ` containing "${check.includes}"` : ""})`,
        );
      }
    } catch (error) {
      failed += 1;
      console.error(`FAIL ${check.path} -> ${error.message}`);
    }
  }

  if (failed) {
    console.error(`\nSmoke test failed: ${failed} check(s) failed.`);
    process.exitCode = 1;
  } else {
    console.log(`\nSmoke test passed (${checks.length} checks).`);
  }
}

main();

