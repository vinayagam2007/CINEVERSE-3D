import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { PNG } from "pngjs";

const BASE = "http://localhost:3000";
const OUT = "shots";
await mkdir(OUT, { recursive: true });

function imageStats(file) {
  const png = PNG.sync.read(readFileSync(file));
  let sum = 0;
  const colors = new Set();
  let bright = 0;
  for (let i = 0; i < png.data.length; i += 4) {
    const r = png.data[i];
    const g = png.data[i + 1];
    const b = png.data[i + 2];
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    sum += lum;
    if (lum > 90) bright++;
    if (colors.size < 5000 && (i / 4) % 7 === 0) {
      colors.add(`${r >> 3}-${g >> 3}-${b >> 3}`);
    }
  }
  return {
    width: png.width,
    height: png.height,
    meanLuma: +(sum / (png.width * png.height)).toFixed(1),
    brightPct: +((bright / (png.width * png.height)) * 100).toFixed(1),
    uniqueColors: colors.size,
  };
}

function compare(a, b) {
  const pngA = PNG.sync.read(readFileSync(a));
  const pngB = PNG.sync.read(readFileSync(b));
  const width = Math.min(pngA.width, pngB.width);
  const height = Math.min(pngA.height, pngB.height);
  let changed = 0;
  let total = 0;
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const i = (pngA.width * y + x) * 4;
      const j = (pngB.width * y + x) * 4;
      const diff =
        Math.abs(pngA.data[i] - pngB.data[j]) +
        Math.abs(pngA.data[i + 1] - pngB.data[j + 1]) +
        Math.abs(pngA.data[i + 2] - pngB.data[j + 2]);
      total++;
      if (diff > 24) changed++;
    }
  }
  return +((changed / total) * 100).toFixed(2);
}

const browser = await chromium.launch({
  executablePath:
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});

const errors = [];
const missing = [];
const trailerResponses = [];

async function openDesktop() {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: "dark",
  });
  const page = await context.newPage();
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const location = msg.location();
      errors.push(
        `${msg.text()} @ ${location.url || "unknown"}:${location.lineNumber ?? 0}`,
      );
    }
  });
  page.on("response", (res) => {
    if (res.status() === 404) missing.push(res.url());
    if (res.url().includes("/trailers/")) {
      trailerResponses.push(`${res.status()} ${res.url().split("/").pop()}`);
    }
  });
  return { context, page };
}

const { page } = await openDesktop();

/* ------------------------------ auth gate ------------------------------ */

await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
await page.waitForURL(/\/login$/, { timeout: 20000 });
await page.waitForTimeout(900);

const loginChecks = await page.evaluate(() => ({
  path: location.pathname,
  tabs: ["Sign in", "Create account"].every((label) =>
    [...document.querySelectorAll("a")].some(
      (link) => link.textContent?.trim() === label,
    ),
  ),
  demoButton: [...document.querySelectorAll("button")].some((button) =>
    /demo account/i.test(button.textContent ?? ""),
  ),
  fields: ["email", "password"].every((id) => Boolean(document.getElementById(id))),
  fontsLoaded: document.fonts.check('900 16px "Outfit"', "Your seat"),
  overflowX:
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
}));
console.log("LOGIN GATE", loginChecks);

await page.mouse.move(420, 300);
await page.mouse.move(760, 420, { steps: 12 });
await page.waitForTimeout(450);
const cursor = await page.evaluate(() => {
  const ring = document.querySelector(".cursor-ring");
  const fx = document.querySelector(".cursor-fx");
  return {
    rendered: Boolean(ring && fx),
    active: document.documentElement.classList.contains("has-cursor-bubble"),
    display: fx ? getComputedStyle(fx).display : null,
    opacity: ring ? getComputedStyle(ring).opacity : null,
    moving: Boolean(ring?.style.transform),
  };
});
console.log("CURSOR BUBBLE", cursor);
await page.screenshot({ path: `${OUT}/10-login.png` });

await page.getByRole("button", { name: /demo account/i }).click();
await page.waitForURL(`${BASE}/`, { timeout: 20000 });
await page.waitForTimeout(1600);
console.log("DEMO LOGIN (one step)", new URL(page.url()).pathname);

const homeChecks = await page.evaluate(() => ({
  title: document.title,
  h1: document.querySelector("h1")?.getAttribute("aria-label"),
  movieCards: document.querySelectorAll('a[href^="/movies/"]').length,
  fontsLoaded:
    document.fonts.check('900 16px "Outfit"', "Neon Rift") &&
    document.fonts.check('600 16px "Manrope"', "Book"),
  signedIn: [...document.querySelectorAll("[title]")].some((node) =>
    node.getAttribute("title")?.includes("demo@cineverse.app"),
  ),
  overflowX:
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
  navVisible: Boolean(document.querySelector("header")),
}));
console.log("HOME", homeChecks);
await page.screenshot({ path: `${OUT}/01-home.png` });
console.log("home stats", imageStats(`${OUT}/01-home.png`));

/* ---------------------- auto-looping hero carousel --------------------- */

// The hero pauses while hovered. Park the pointer on the header so the timer is
// running before we measure the advance.
await page.mouse.move(720, 18);
await page.waitForTimeout(350);

const carousel = await page.evaluate(() => {
  const section = document.querySelector('[aria-roledescription="carousel"]');
  return {
    present: Boolean(section),
    slide: section?.querySelector("h1")?.getAttribute("aria-label") ?? null,
    dots: section?.querySelectorAll('[aria-label^="Show "]').length ?? 0,
    controls: Boolean(
      section?.querySelector('[aria-label="Previous movie"]') &&
        section?.querySelector('[aria-label="Next movie"]'),
    ),
    counter: /01 \/ \d\d/.test(section?.textContent ?? ""),
  };
});
await page.waitForTimeout(7200);
const carouselAfter = await page.evaluate(
  () =>
    document
      .querySelector('[aria-roledescription="carousel"] h1')
      ?.getAttribute("aria-label") ?? null,
);
console.log("CAROUSEL", {
  ...carousel,
  nextSlide: carouselAfter,
  advanced: Boolean(carousel.slide) && carousel.slide !== carouselAfter,
});

/* ------------------------------- themes -------------------------------- */

async function readTheme() {
  return page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    stored: (() => {
      try {
        return localStorage.getItem("cineverse-theme");
      } catch {
        return null;
      }
    })(),
    bodyColor: getComputedStyle(document.body).color,
    colorScheme: getComputedStyle(document.documentElement).colorScheme,
  }));
}

const themeInitial = await readTheme();
await page.getByRole("button", { name: /switch to light mode/i }).click();
await page.waitForTimeout(600);
const themeLight = await readTheme();
await page.screenshot({ path: `${OUT}/08-home-light.png` });
const lightStats = imageStats(`${OUT}/08-home-light.png`);
await page.getByRole("button", { name: /switch to dark mode/i }).click();
await page.waitForTimeout(600);
const themeBack = await readTheme();
console.log("THEME", {
  initial: themeInitial,
  light: themeLight,
  restored: themeBack,
  lightStats,
});

const bookHref = await page.$$eval(
  'a[href^="/book/"]',
  (links) => links[0]?.getAttribute("href"),
);
const movieHref = await page.$eval('a[href^="/movies/"]', (link) =>
  link.getAttribute("href"),
);

await page.goto(`${BASE}${movieHref}`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1600);
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/02-movie.png` });
console.log("movie stats", imageStats(`${OUT}/02-movie.png`));

/* ------------------------------- booking ------------------------------- */

await page.goto(`${BASE}${bookHref}`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(7000);
await page.screenshot({ path: `${OUT}/03-booking.png` });
console.log("booking stats", imageStats(`${OUT}/03-booking.png`));

const canvas = page.locator("canvas").first();
const canvasBox = await canvas.boundingBox();
await canvas.screenshot({ path: `${OUT}/canvas-a.png` });
await page.waitForTimeout(1400);
await canvas.screenshot({ path: `${OUT}/canvas-b.png` });
console.log("canvas box", canvasBox);
console.log("canvas stats", imageStats(`${OUT}/canvas-a.png`));
console.log(
  "canvas motion %",
  compare(`${OUT}/canvas-a.png`, `${OUT}/canvas-b.png`),
);
console.log("trailer requests", trailerResponses);

const bookingChecks = await page.evaluate(() => ({
  canvas: Boolean(document.querySelector("canvas")),
  overlayLive: document.body.innerText.toLowerCase().includes("live 3d hall"),
  legendAvailable: document.body.innerText.includes("Available"),
  viewButtons: ["audience", "balcony", "screen"].every((view) =>
    document.body.innerText.toLowerCase().includes(view),
  ),
  prefilledName: document.getElementById("name")?.value,
  overflowX:
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
}));
console.log("BOOKING", bookingChecks);

await page.getByRole("button", { name: /Pick best 2/i }).click();
await page.waitForTimeout(600);
const selection = await page.evaluate(() => {
  const form = document.querySelector("form");
  const text = form ? form.innerText : "";
  const chips = [...document.querySelectorAll("button")].filter((button) =>
    /^[A-J]\d+/.test(button.textContent?.trim() ?? ""),
  ).length;
  return { text, chips };
});
console.log(
  "selected seats",
  /[A-J]\d+/.test(selection.text),
  selection.text.match(/[A-J]\d+/g)?.slice(0, 4),
  "chips",
  selection.chips,
);
await page.screenshot({ path: `${OUT}/04-booking-selected.png` });

await page.getByLabel("Full name").fill("Audit User");
await page.getByLabel("Email").fill("audit@example.com");
await page.getByLabel("Mobile").fill("9876543210");
await page.getByRole("button", { name: /Pay .* Confirm/i }).click();
await page.waitForURL(/\/ticket\//, { timeout: 25000 });
await page.waitForTimeout(1200);
const ticket = await page.evaluate(() => ({
  url: location.pathname,
  qrNaturalWidth:
    document.querySelector('img[alt^="QR code"]')?.naturalWidth ?? 0,
  qrSrcPrefix: document
    .querySelector('img[alt^="QR code"]')
    ?.getAttribute("src")
    ?.slice(0, 22),
  hasCode: /CV3D-/.test(document.body.innerText),
  hasTotal: /total paid/i.test(document.body.innerText),
  overflowX:
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
}));
console.log("TICKET", ticket);
await page.screenshot({ path: `${OUT}/05-ticket.png`, fullPage: true });

await page.goto(`${BASE}/my-bookings`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1200);
const myBookings = await page.evaluate(() => ({
  hasTicket: /CV3D-/.test(document.body.innerText),
  overflowX:
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
}));
console.log("MY BOOKINGS", myBookings);

/* -------------------------------- APIs --------------------------------- */

const api = await page.evaluate(async () => {
  const results = {};
  let response = await fetch("/api/bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ showId: "bad", seats: [] }),
  });
  results.invalidShow = `${response.status} ${(await response.json()).error}`;
  response = await fetch("/api/bookings?ids=nope");
  results.getUnknown = `${response.status} ${JSON.stringify(
    await response.json(),
  )}`;
  response = await fetch("/manifest.webmanifest");
  results.manifest = `${response.status} ${(await response.json()).short_name}`;
  response = await fetch("/icons/icon-192.png");
  results.icon = `${response.status} ${response.headers.get("content-type")}`;
  return results;
});
console.log("API (signed in)", api);

await page.getByRole("button", { name: "Sign out" }).click();
await page.waitForURL(/\/login$/, { timeout: 15000 });
const loggedOut = await page.evaluate(async () => {
  const response = await fetch("/api/bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ showId: "bad", seats: [] }),
  });
  return { status: response.status, error: (await response.json()).error };
});
console.log("LOGOUT", loggedOut);

/* ------------------------------ register ------------------------------- */

const stamp = Date.now();
const email = `audit+${stamp}@example.com`;
await page.goto(`${BASE}/register`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(500);
await page.getByLabel("Full name").fill("Audit Tester");
await page.getByLabel("Email").fill(email);
await page.getByLabel("Mobile").fill("9000000000");
await page.getByLabel("Password", { exact: true }).fill("auditpass123");
await page.getByLabel("Confirm password").fill("auditpass123");
await page.getByRole("button", { name: /^Create account$/ }).click();
await page.waitForURL(`${BASE}/`, { timeout: 20000 });
await page.waitForTimeout(1600);

const registered = await page.evaluate(() => ({
  signedIn: [...document.querySelectorAll("[title]")].some((node) =>
    node.getAttribute("title")?.includes("audit+"),
  ),
  path: location.pathname,
}));
console.log("REGISTER", { ...registered, email });
await page.getByRole("button", { name: "Sign out" }).click();
await page.waitForURL(/\/login$/, { timeout: 15000 });

// A fresh account can sign in again with one step.
await page.getByLabel("Email").fill(email);
await page.getByLabel("Password", { exact: true }).fill("auditpass123");
await page.getByRole("button", { name: /^Sign in$/ }).click();
await page.waitForURL(`${BASE}/`, { timeout: 20000 });
await page.waitForTimeout(1400);
const directLogin = await page.evaluate(() => ({
  path: location.pathname,
  signedIn: [...document.querySelectorAll("[title]")].some((node) =>
    node.getAttribute("title")?.includes("audit+"),
  ),
}));
console.log("LOGIN (one step)", directLogin);
await page.getByRole("button", { name: "Sign out" }).click();
await page.waitForURL(/\/login$/, { timeout: 15000 });

/* -------------------------------- mobile ------------------------------- */

const mobileContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  colorScheme: "dark",
});
const mobile = await mobileContext.newPage();
await mobile.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
await mobile.waitForURL(/\/login$/, { timeout: 20000 });
await mobile.waitForTimeout(700);
await mobile.screenshot({ path: `${OUT}/12-login-mobile.png` });
const mobileLogin = await mobile.evaluate(() => ({
  overflowX:
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
  demoButton: [...document.querySelectorAll("button")].some((button) =>
    /demo account/i.test(button.textContent ?? ""),
  ),
}));
console.log("MOBILE LOGIN", mobileLogin);

await mobile.getByRole("button", { name: /demo account/i }).click();
await mobile.waitForURL(`${BASE}/`, { timeout: 20000 });
await mobile.waitForTimeout(1600);
const mobileHome = await mobile.evaluate(() => ({
  overflowX:
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
  h1: document.querySelector("h1")?.getAttribute("aria-label"),
}));
await mobile.screenshot({ path: `${OUT}/06-mobile-home.png` });
await mobile.goto(`${BASE}${bookHref}`, { waitUntil: "domcontentloaded" });
await mobile.waitForTimeout(7000);
const mobileBooking = await mobile.evaluate(() => ({
  overflowX:
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
  canvas: Boolean(document.querySelector("canvas")),
  payButton: [...document.querySelectorAll("button")].some((button) =>
    button.textContent?.includes("Confirm"),
  ),
}));
await mobile.screenshot({ path: `${OUT}/07-mobile-booking.png` });
console.log("MOBILE HOME", mobileHome);
console.log("MOBILE BOOKING", mobileBooking);

/* --------------------------- legacy 2D fallback ------------------------ */

const legacyContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  colorScheme: "dark",
  userAgent:
    "Mozilla/5.0 (Linux; Android 8.1.0; SM-G960F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36",
});
const legacy = await legacyContext.newPage();
await legacy.addInitScript(() => {
  Object.defineProperty(navigator, "deviceMemory", { get: () => 2 });
  Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 2 });
});
await legacy.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
await legacy.waitForTimeout(500);
await legacy.getByRole("button", { name: /demo account/i }).click();
await legacy.waitForURL(`${BASE}/`, { timeout: 20000 });
await legacy.waitForTimeout(700);
await legacy.goto(`${BASE}${bookHref}`, { waitUntil: "domcontentloaded" });
await legacy.waitForTimeout(2200);
const legacyBooking = await legacy.evaluate(() => ({
  twoDMap: document.body.innerText.toLowerCase().includes("2d seat map"),
  canvas: Boolean(document.querySelector("canvas")),
  seatButtons: document.querySelectorAll('button[aria-label^="Seat "]').length,
  overflowX:
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
}));
await legacy.screenshot({ path: `${OUT}/14-2d-seat-map.png` });
console.log("LEGACY MOBILE", legacyBooking);
await legacyContext.close();

/* -------------------------------- errors ------------------------------- */

const expected = /status of (400|401)/;
console.log(
  "PAGE ERRORS",
  errors.filter((error) => !expected.test(error)),
);
console.log("404S", missing);

await browser.close();
