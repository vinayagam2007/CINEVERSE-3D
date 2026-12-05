import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const BASE = "http://localhost:3000";
const OUT = "shots";
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath:
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});

const logs = [];

function watch(page) {
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") {
      logs.push(`[${msg.type()}] ${msg.text()}`);
    }
  });
  page.on("pageerror", (err) => logs.push(`[pageerror] ${err.message}`));
}

async function signInWithDemo(page) {
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  if (/\/login$/.test(new URL(page.url()).pathname)) {
    await page.waitForTimeout(600);
    await page.getByRole("button", { name: /demo account/i }).click();
    await page.waitForURL(`${BASE}/`, { timeout: 20000 });
  }
  await page.waitForTimeout(1800);
}

const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();
watch(page);

let loaded = false;
for (let i = 0; i < 40; i++) {
  try {
    await page.goto(`${BASE}/`, {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });
    loaded = true;
    break;
  } catch {
    await page.waitForTimeout(1000);
  }
}
if (!loaded) {
  console.log("SERVER NOT READY");
  await browser.close();
  process.exit(1);
}

await signInWithDemo(page);
await page.screenshot({ path: `${OUT}/01-home.png` });

const bookHref = await page.$$eval(
  'a[href^="/book/"]',
  (links) => links[0]?.getAttribute("href"),
);
const movieHref = await page.$eval('a[href^="/movies/"]', (link) =>
  link.getAttribute("href"),
);
console.log("movieHref", movieHref);
console.log("bookHref", bookHref);

await page.goto(`${BASE}${movieHref}`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2000);
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/02-movie.png` });

await page.goto(`${BASE}${bookHref}`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(8000);
await page.screenshot({ path: `${OUT}/03-booking.png` });

const pick = page.getByRole("button", { name: /Pick best 2/i });
if (await pick.count()) {
  await pick.click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/04-booking-selected.png` });
}

await page.getByLabel("Full name").fill("Aravind Kumar");
await page.getByLabel("Email").fill("aravind@example.com");
await page.getByLabel("Mobile").fill("9876543210");
await page.getByRole("button", { name: /Pay .* Confirm/i }).click();
await page.waitForURL(/\/ticket\//, { timeout: 60000 }).catch(() => {});
await page.waitForTimeout(2500);
await page.screenshot({ path: `${OUT}/05-ticket.png`, fullPage: true });
console.log("final url", page.url());

const mobileContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
});
const mobile = await mobileContext.newPage();
watch(mobile);
await signInWithDemo(mobile);
await mobile.screenshot({ path: `${OUT}/06-mobile-home.png`, fullPage: false });
await mobile.goto(`${BASE}${bookHref}`, { waitUntil: "domcontentloaded" });
await mobile.waitForTimeout(7000);
await mobile.screenshot({ path: `${OUT}/07-mobile-booking.png`, fullPage: false });

console.log("--- browser logs ---");
console.log(logs.slice(0, 30).join("\n"));

await browser.close();
