# CINEVERSE 3D

A full-stack, cinema-style ticket booking app with a real-time 3D theatre. Open
the app, sign in (or create an account), pick a movie, watch its trailer on the
curved theatre screen, choose seats inside a 3D auditorium, pay (simulated) and
get an instant QR e-ticket. Works on desktop and mobile, has dark and light
themes, and can be installed as a PWA.

> Movies, showtimes and payments are simulated/demo-only. No real money moves.
> Real public movie titles (e.g. **Ramayana**) and real Chennai cinema names
> (**PVR**, **Mayajal**, **Sathyam/SPI**, **INOX**, **Cinepolis**, …) are used
> for recognition only — **not affiliated**; verify real listings on official
> sites; artwork/trailers are placeholders.

## Features

- **Account gate** — the app opens on a cinematic sign-in / registration screen.
  Register with name, email, mobile and password, or jump straight in with the
  demo account. Sessions use an httpOnly cookie and salted scrypt password hashes.
- **One-step sign-in** — new accounts, existing accounts and the demo account go
  straight to the home page after registration or correct credentials. No email
  code or second step is required.
- **Dark and light themes** — a sun/moon toggle in the nav (and on the auth
  screens) flips the whole palette. The choice is stored in `localStorage`, applied
  before hydration so there is no flash, and falls back to the OS preference.
  Posters, the 3D hall and the e-ticket stay cinematic-dark in both themes.
- **Auto-looping movie showcase** — the home hero rotates through every
  now-showing film every 6.5 seconds with dots, previous/next controls, and a
  per-movie book link. It pauses on hover/focus and respects reduced motion.
- **3D theatre hall** — curved video screen playing the selected movie's trailer,
  raked seat rows, aisle gaps, screen glow, ambient lights and three camera
  presets (Audience / Balcony / Screen).
- **Real-world 3D seats** — every chair has a rounded upholstered cushion,
  reclined backrest, headrest, shared armrests, cupholder, pedestal and, for
  Recliner rows, a footrest. Silver / Gold / Recliner finishes follow the tier.
- **Device-aware booking view** — modern browsers with WebGL 2 get the immersive
  3D hall; older phones, browsers without WebGL 2 and data-saver sessions
  automatically get a touch-friendly 2D seat map. If the 3D context is lost, the
  page switches to 2D without a reload. Both views support the same seat
  selection and checkout, and a **Seat list** button opens the keyboard-accessible
  2D grid over the 3D hall.
- **Seat booking in 3D** — click seats in the hall, or use **Pick best 2** for an
  automatic centre-row pair. Silver / Gold / Recliner tiers with per-format
  pricing. Name/email/phone are prefilled from the signed-in profile. Selected
  seats are held for five minutes and availability refreshes live every 20 s.
- **Three-plus venues, fourteen days** — every film runs at a curated sample of
  real Chennai cinemas (PVR LULU, PVR Koyambedu, PVR Phoenix Velachery,
  Sathyam/SPI, INOX, Cinepolis, Mayajal, OMR) with independent seat inventory,
  five slots a day for today + 13 days. Showtimes, screen names and auditorium
  numbering are simulated; not exhaustive and not affiliated.
- **Search and filters** — find films by title, cast, genre or language, then
  narrow by genre, language and format (2D / 3D / IMAX 3D) and sort by rating,
  title or runtime. Sold-out and filling-fast showtimes are marked.
- **Promos and rewards** — `CINEVERSE10` (10% off) and `FIRSTSHOW` (15% off) apply
  to the seat subtotal; every ₹100 earns a reward point, and 1 point = ₹1 that
  can be redeemed on a booking once 10+ points have accumulated.
- **Working checkout** — server-side auth and seat validation, sold-seat conflict
  detection (`409`), simulated payment, booking code (`CV3D-XXXXXX`), signed QR
  e-ticket and add-to-calendar (`.ics`). Bookings can be cancelled before
  showtime with an automatic refund and cancellation notice.
- **My Bookings** — fetched from the server for the signed-in account with
  Upcoming / Past / Cancelled filters, status badges and a checked-in state.
- **Profile and account** — update name/phone, change password (other sessions are
  revoked), **forgot-password reset via a single-use emailed link**, see a
  loyalty balance, sign out everywhere, or delete the account and its bookings.
- **Admin check-in** — accounts listed in `CINEVERSE_ADMIN_EMAILS` get a box-office
  page that validates signed QR tickets (camera scan or typed code), masks
  customer emails, and shows a recent-activity audit log.
- **Coming-soon alerts** — request a reminder for unreleased films; entries are
  stored locally and delivered through the configured mail/webhook adapter.
- **Installable and offline-aware** — web app manifest, generated icons, a service
  worker offline shell, a dedicated `/offline` page, and a PWA install prompt.
  Live seat data still requires the network.
- Responsive layout for desktop and mobile, cinematic poster art, dark/light themes.

## Tech

- Next.js 16 (App Router, route groups, async cookies) + React 19 + TypeScript
- React Three Fiber, drei, three.js, three-stdlib
- Device capability detection (WebGL 2 + mobile hardware) with a 2D fallback
- Tailwind CSS v4
- JSON-file data store (`data/db.json`) with atomic writes and corrupt-file recovery
- Node `crypto` scrypt password hashing and random session tokens
- `qrcode` for QR generation
- `sharp` (dev helper) for PWA icons
- `tsx` + Node's test runner for unit/integration tests
- Playwright-core + Edge/SwiftShader for the optional visual audit

## Run it

```bash
cd C:\Users\vinay\CINEVERSE-3D\cineverse-3d
npm install
npm run dev
```

No email or SMTP setup is needed.

Open <http://localhost:3000>. You will land on **`/login`**.

- **Demo account:** press **Explore with demo account** — no credentials, straight
  to the home page.
- **New account:** open **Create account** (or `/register`), fill in your details
  and press **Create account**. You are signed in and taken straight to the home
  page.

For a production build:

```bash
npm run build
npm start
```

## Demo flow

1. Open the app → sign in, create an account, or press **Explore with demo
   account** to go straight to the home page.
2. Home page → the hero auto-cycles through the now-showing movies. Pick one
   (e.g. **Neon Rift**), or use the dots / arrows to browse.
3. Toggle the sun/moon icon in the nav to try the light theme.
4. Movie page → trailer preview and date/showtime choices.
5. Choose a showtime → 3D booking hall opens.
6. Click seats on the 3D seat map (or the automatic 2D map on older devices), or
   press **Pick best 2**.
7. Confirm the prefilled name, email and mobile number.
8. Press **Pay ₹… · Confirm** — payment is simulated instantly.
9. The ticket page shows the booking code and a scannable QR code.
10. **My bookings** lists every ticket on your account.
11. Sign out from the avatar menu in the nav (logout icon).

**3D controls:** drag to orbit, scroll/pinch to zoom, tap/click a seat to select or
deselect it.

## Accounts and data

- Everything lives in `data/db.json`:
  - `users` — name, email, mobile and scrypt password hash
  - `sessions` — random 30-day session tokens (`httpOnly` cookie
    `cineverse_session`)
  - `bookings` — tickets, payment records, promo/reward data and status
  - `holds` — short-lived (5 min) seat reservations
  - `interests` — coming-soon reminder signups
- Routes under `app/(app)` are protected by a server layout; signed-out visitors
  are redirected to `/login`. Use `?next=/book/...` to return after signing in.
- Registration, login and the demo account all start a session immediately.
- APIs under `/api/bookings`, `/api/seats`, `/api/holds` and `/api/notify`
  require a session (except `/api/notify`, which accepts a signed-in user or a
  supplied email). Auth APIs are `/api/auth/{register,login,demo,logout,me}` plus
  `/api/auth/{profile,password,account,logout-all}`.
- Some seats are deterministically pre-sold per show so the hall looks busy. Those
  seats are derived from the show ID, not stored in the database.
- Reset **everything** (users, sessions, bookings, holds, interests) with:

  ```bash
  npm run db:reset            # live store
  npm run db:reset:audit      # throwaway audit store
  npm run db:prune            # drop demo/audit users only
  ```

  This logs everyone out and re-seeds the demo account on the next demo login.
- `CINEVERSE_DB_PATH` points the store at another file (used by the test suite and
  the isolated audit server).
- Writes are atomic (temp file + rename). A malformed store is never silently
  overwritten: it is copied to `data/db.corrupt-<timestamp>.json` and the request
  fails loudly.
- Passwords are hashed with scrypt; deleting/replacing `data/db.json` is the only
  way to remove accounts without the profile UI.
- The JSON store is intended for local demos only — not for multi-instance
  production deployment.

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `CINEVERSE_DB_PATH` | `data/db.json` | Alternate JSON store path (when no `MONGODB_URI`) |
| `MONGODB_URI` | unset | **MongoDB Atlas** connection string; uses shared DB instead of JSON. `CINEVERSE_MONGODB_URI` alias |
| `MONGODB_DB` | `cineverse` | Atlas database name |
| `MONGODB_COLLECTION` | `store` | Atlas collection name |
| `CINEVERSE_ADMIN_EMAILS` | empty | Comma-separated emails allowed into `/admin` |
| `CINEVERSE_DEMO_ENABLED` | `1` | Set `0` to disable the shared demo login |
| `CINEVERSE_PAYMENT_PROVIDER` | `demo` | `demo` works offline; other values return `503` until wired |
| `CINEVERSE_INSECURE_COOKIE` | unset | Set `1` for plain-HTTP local sessions in production mode |
| `CINEVERSE_TICKET_SECRET` | dev demo secret | Long random string used to sign QR payloads |
| `RESEND_API_KEY` | unset | Enables Resend mail delivery |
| `CINEVERSE_EMAIL_FROM` | Resend onboarding sender | From header for notification emails |
| `CINEVERSE_NOTIFICATION_WEBHOOK` | unset | Generic webhook for notifications |
| `CINEVERSE_OUTBOX_DIR` | `data/outbox` | Where local notification copies are written |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Canonical URL for metadata/sitemap |

See `.env.example` for a commented template. For hosting see `DEPLOYMENT.md`.

### Security notes

- Sessions are `httpOnly`, `sameSite=lax`, and `secure` by default in production.
- Every mutating API checks the request origin (same-origin CSRF guard) and applies
  per-IP rate limits on login, registration, demo, bookings, holds, passwords,
  and password reset.
- Passwords use salted scrypt; changing a password rotates the session and
  invalidates the old cookie. **Forgot-password** issues a single-use, 30-minute,
  hashed reset token and revokes all sessions on reset; the response never
  reveals whether an account exists.
- **Explore with demo account** signs everyone into one shared demo user. Set
  `CINEVERSE_DEMO_ENABLED=0` before exposing the app publicly.
- Admin and box-office tools require an email in `CINEVERSE_ADMIN_EMAILS`.
- **QR tickets are HMAC-signed.** Set a long random `CINEVERSE_TICKET_SECRET`;
  gate scans verify the signature, and typing the booking code remains a fallback.
- **Security headers** are emitted on every route: `Content-Security-Policy`,
  `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`,
  `Permissions-Policy` (camera for self only on the box-office scanner) and HSTS
  in production.
- Payment is a demo adapter. Real gateways fail loudly with `503` until a provider
  and credentials are configured.
- Email uses env-driven adapters with a local outbox fallback; no
  production inbox is contacted unless credentials are set.

## Pricing

| Tier     | Base price | 2D  | 3D (+₹60) | IMAX 3D (+₹140) |
| -------- | ---------- | --- | --------- | --------------- |
| Silver   | ₹190       | ₹190 | ₹250     | ₹330            |
| Gold     | ₹260       | ₹260 | ₹320     | ₹400            |
| Recliner | ₹420       | ₹420 | ₹480     | ₹560            |

A ₹30-per-seat convenience fee is added at checkout. Seats are capped at 10 per
booking. Promo codes discount the seat subtotal only. Every ₹100 of the final
total earns one reward point; 1 point = ₹1 and can be redeemed at checkout once
10+ points have accumulated. Cancelled bookings release their points.

## Project structure

```
app/
  layout.tsx                  Root shell, metadata, fonts, theme init, service worker
  login/page.tsx              Sign-in screen
  register/page.tsx           Registration screen
  offline/page.tsx            Offline fallback page
  manifest.ts                 PWA manifest
  robots.ts / sitemap.ts      Crawler metadata
  opengraph-image.tsx         Generated social preview
  (app)/
    layout.tsx                Auth gate + Nav/Footer + session provider
    page.tsx                  Home — hero, searchable/filterable film browser
    movies/[id]/page.tsx      Movie detail, trailer, venue/date/showtime picker
    book/[showId]/page.tsx    Server page that prepares show + seat data
    ticket/[id]/page.tsx      QR e-ticket (owner-only for new bookings)
    my-bookings/page.tsx      Account bookings list
    profile/page.tsx          Profile, password, sign-out-all, delete account
    admin/page.tsx            Box-office check-in (admin emails only)
  api/
    auth/                     register · login · demo · logout · me · profile ·
                              password · account · logout-all
    bookings/                 Auth-protected create/list, cancel/status
    seats/                    Live seat availability
    holds/                    Timed seat holds
    admin/check-in/           Ticket code check-in
    notify/                   Coming-soon reminder signup
components/
  ThemeToggle.tsx               Dark/light toggle with localStorage persistence
  HeroCarousel.tsx              Auto-looping now-showing showcase
  MovieBrowser.tsx              Search, filters and sort for the catalogue
  ComingSoonCard.tsx            Coming-soon reminder signup
  ServiceWorker.tsx             Registers the offline shell in production
  auth/AuthExperience.tsx       Login/register UI
  auth/AuthProvider.tsx         Current-user context for client components
  booking/BookingExperience.tsx Booking UI, holds, promos, checkout
  booking/TheaterScene.tsx      R3F theatre, realistic seats, lights, cameras
  booking/TheaterCanvas.tsx     Client-only dynamic wrapper for the scene
  booking/SeatMap2D.tsx         Touch-friendly, keyboard-accessible seat map
  booking/useRenderMode.ts      Client capability detection + 2D fallback
  Nav.tsx                       Signed-in user chip, theme toggle, sign out
  MyBookings.tsx                Server-backed ticket list with filters
  AdminDashboard.tsx            Box-office check-in
  ProfileExperience.tsx         Account settings
lib/
  auth.ts                     scrypt hashing, cookie sessions, demo/admin config
  db.ts                       Atomic JSON persistence + holds/interests
  device.ts                   WebGL 2 + mobile hardware detection
  movies.ts                   Movie catalogue (real titles, demo listings)
  shows.ts                    14-day, venue-aware showtime generation
  venues.ts                   Real-named Chennai cinemas (demo, not affiliated)
  seatmap.ts                  Seat rows, tiers, pricing, pre-sold seats
  promos.ts                   Demo promo codes and reward points
  payments.ts                 Payment adapter seam
  notifications.ts            Email/webhook/outbox delivery
  rate-limit.ts               In-memory per-IP limits
  request.ts                  Same-origin CSRF guard
  types.ts, utils.ts          Shared types and formatting helpers
public/
  trailers/                   Bundled demo trailers
  icons/                      Generated PWA/apple icons
  sw.js                       Offline shell service worker
data/db.json                  Users, sessions, bookings, holds, interests (runtime)
tests/                        Unit and integration tests (node:test)
scripts/
  audit.mjs                   Auth + booking + visual/API audit (Playwright)
  serve-audit.mjs             Starts the server against a throwaway DB
  db.mjs                      reset / prune the JSON store
  visual-check.mjs            Screenshot capture helper
  make-icons.mjs              Regenerates PWA icons with sharp
shots/                        Screenshots produced by the audit scripts
```

## Quality checks

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm test            # unit + integration tests against a temp DB
npm run build       # production build
npm run smoke       # HTTP smoke test against a running server
```

CI runs typecheck + lint + tests + build, then a `smoke` job against a
production server. See `.github/workflows/ci.yml`.

The visual/API audit needs a production server and Microsoft Edge:

```bash
npm run build
npm run db:reset:audit
npm run start:audit        # serves on port 3000 with data/audit-db.json
npm run audit              # in a second terminal
```

`npm run audit` writes only to the throwaway audit database, so the live store is
untouched. `npm run shots` refreshes screenshots in `shots/`.

## Known limitations

- **Payments are simulated.** The demo adapter marks bookings paid instantly. Wire
  a real provider through `lib/payments.ts` before charging anyone.
- **No production mail delivery by default.** Reminder and booking notifications
  fall back to `data/outbox` unless `RESEND_API_KEY` or
  `CINEVERSE_NOTIFICATION_WEBHOOK` is set.
- **JSON storage is single-process by default.** Atomic writes protect against
  partial files, not concurrent multi-instance deployments. Set `MONGODB_URI`
  to use **MongoDB Atlas** shared persistence (see `DEPLOYMENT.md`); a fully
  atomic cross-instance seat-conflict transaction is still not implemented.
- **Seat holds are best-effort.** They expire after five minutes and are re-checked
  at confirmation, but there is no websocket/live sync; availability refreshes
  every 20 seconds.
- **Bangalore/Chennai times are local.** Showtimes use the server's local clock and
  English/INR formatting; there is no per-user timezone or multi-language UI yet.
- **Camera QR scanning needs `BarcodeDetector`.** Chrome/Edge/Safari recent use the
  native scanner; other browsers fall back to typing the booking code.
- **Offline mode caches only the shell.** The `/offline` page and static assets are
  available offline; browsing live shows and booking require a connection.
- **Artwork and trailers are placeholders.** Posters are generated in-app and
  trailers are openly licensed demo shorts, not real film artwork; real titles
  don't imply licensing or affiliation.

## Notes

- Show IDs embed the venue, date, slot and format, e.g.
  `neon-rift--anna-nagar--2026-12-04--1030--3d`, so old showtimes expire naturally.
  Legacy IDs without a venue still resolve to the first house.
- Trailers are openly licensed demo shorts (Sintel, Big Buck Bunny, Flower) bundled
  under `public/trailers/` to avoid cross-origin video issues with the WebGL
  texture.
- Fonts load from Google Fonts with system fallbacks; 3D and booking work offline,
  fonts simply fall back.
- Carousel autoplay and decorative animations are disabled automatically for
  users who prefer reduced motion.
- The theme lives in `localStorage` under `cineverse-theme`; `components/ThemeBoot.tsx`
  applies the stored/system theme after hydration (no inline `<script>`, avoids
  React 19 "script rendered on the client" and hydration-mismatch issues).
