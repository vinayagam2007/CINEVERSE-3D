# Deploying CINEVERSE 3D

CINEVERSE is a **Next.js 16 App Router** app. `npm run build` + `npm start` is
all that's needed; nothing else is required for local/demo use. The commands
below are ready-to-run templates — **no hosted instance is provisioned by these
files**, and you still need a provider account + TLS.

## Requirements

- **Node 20+** (22 recommended)
- Persistent writable storage for `data/` (see *Storage*)
- HTTPS in production (session cookies are `secure`; only set
  `CINEVERSE_INSECURE_COOKIE=1` for plain-HTTP local testing)

## Option A — self-hosted Node (recommended)

```bash
npm ci
npm run build

# production env (set real secrets in the shell, never commit them)
export NEXT_PUBLIC_SITE_URL="https://cineverse.example.com"
export CINEVERSE_TICKET_SECRET="$(openssl rand -hex 32)"
export CINEVERSE_ADMIN_EMAILS="you@example.com"
export CINEVERSE_DEMO_ENABLED=0
export CINEVERSE_DB_PATH="/var/lib/cineverse/db.json"

npx next start -H 0.0.0.0 -p 3000   # or: npm start
```

Put a TLS-terminating reverse proxy (Caddy/nginx) in front, then run under a
process manager (systemd/PM2/Docker). `NEXT_PUBLIC_SITE_URL` must match the
public origin for canonical links, sitemap, QR ticket + password-reset links.

## Option B — Docker

```bash
# secrets via shell env; nothing sensitive is committed
export CINEVERSE_TICKET_SECRET="$(openssl rand -hex 32)"
export NEXT_PUBLIC_SITE_URL="https://cineverse.example.com"
export CINEVERSE_ADMIN_EMAILS="you@example.com"

docker compose up --build -d
# app on http://localhost:3000 ; data persisted in the `cineverse-data` volume
```

Or without compose:

```bash
docker build -t cineverse-3d .
docker run -d -p 3000:3000 \
  -v cineverse-data:/app/data \
  -e NEXT_PUBLIC_SITE_URL="https://cineverse.example.com" \
  -e CINEVERSE_TICKET_SECRET="$(openssl rand -hex 32)" \
  -e CINEVERSE_ADMIN_EMAILS="you@example.com" \
  -e CINEVERSE_DEMO_ENABLED=0 \
  cineverse-3d
```

> Docker isn't installed in this environment, so the image isn't built/verified
> here; the app itself builds with `npm run build`.

## Option C - MongoDB Atlas persistence (recommended for serverless)

App hosting is separate; this replaces the **JSON store** with a **MongoDB
Atlas** database. The app stores the whole `Database` object as one document
(`_id: "cineverse"`) in `MONGODB_DB.MONGODB_COLLECTION`, reusing the same
`readDb`/`writeDb` logic. With `MONGODB_URI` set, `CINEVERSE_DB_PATH` JSON is
ignored; without it, the JSON fallback is used. **Nothing real-time is needed.**

1. **Create a MongoDB Atlas cluster** at https://cloud.mongodb.com and note the
   project. (M0 free tier works for a demo.)
2. **Create a database user** with read/write on the `cineverse` DB. Don't reuse
   admin.
3. **Network Access:** for serverless (Vercel) allow `0.0.0.0/0`, or add your
   app's egress IPs; otherwise `getCurrentUser` can't read sessions.
4. **Get the connection string** `mongodb+srv://user:pass@cluster.mongodb.net/?retryWrites=true&w=majority`.
   **Never commit it**; put it in env/secrets only. We don't print it.
5. **Set env** (e.g. Vercel → Project → Environment Variables → Production):
   ```
   MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/?retryWrites=true&w=majority
   MONGODB_DB=cineverse
   MONGODB_COLLECTION=store
   ```
   Alias `CINEVERSE_MONGODB_URI`. On Vercel, remove `CINEVERSE_DB_PATH=/tmp/...`
   (it's only used when no Mongo URI is set).
6. **Deploy.** `mongodb` driver is bundled. On first write a `cineverse` doc is
   upserted; `npm run db:reset` only resets the JSON file, not Atlas.

This fixes **shared persistence** for sessions/users/bookings across serverless
instances, so `POST /api/auth/login` + `GET /` `getCurrentUser()` see the same
session. **Honest caveat:** the in-process `enqueue` + `replaceOne` is not
cross-instance atomic; two instances can race `createBookingChecked`. A full
production rollout should add a Mongo transaction or unique seat index.
MongoDB Atlas is a database, **not app hosting**; still host Next.js
(Vercel/Docker/Node).

## Option D - Render (backend + frontend web service)

**Not a separate backend package**; Next.js `app/api/**` ships on the same Render
web service. `render.yaml` Blueprint is included:

```text
buildCommand: npm ci && npm run build
startCommand: npx next start -H 0.0.0.0 -p $PORT
healthCheckPath: /login
```

1. **Render dashboard → New → Blueprint**, pick
   `https://github.com/vinayagam2007/CINEVERSE-3D.git`, branch `main`.
2. Set secrets (`sync: false`, never committed): `NEXT_PUBLIC_SITE_URL`
   (`https://<your-service>.onrender.com`), `CINEVERSE_TICKET_SECRET`,
   `CINEVERSE_ADMIN_EMAILS`, `MONGODB_URI`, `RESEND_API_KEY`, etc.
3. **Storage:** use **MongoDB Atlas** (`MONGODB_URI`) so a stateless/free Render
   service has shared persistence; allow Render egress in Atlas. JSON fallback
   needs a **paid Render persistent disk**; `/tmp` is ephemeral.
4. `CINEVERSE_INSECURE_COOKIE` unset (Render serves HTTPS). 
5. `PORT` is provided by Render; app binds `0.0.0.0`.

Without a `RENDER_API_KEY`/account this is a template, not a live deploy.

## Option E - GitHub + managed platform

The repo is connected to `https://github.com/vinayagam2007/CINEVERSE-3D.git`.
On a managed Node host (Vercel/Render/Railway/Fly/Netlify-Node/etc.):

- Build `npm ci && npm run build`, start `npm start`, output `.next`.
- Set the env vars in *Configuration* below.
- **Storage caveat:** most serverless hosts have ephemeral filesystems and run
  multiple instances. The built-in **JSON store is single-process** and not
  safe there. Use **Option A/B with a persistent volume**, **Option C
  (MongoDB Atlas)**, or replace `lib/db.ts` further.

## Configuration

See `.env.example`. Most relevant for hosting:

| Variable | Production guidance |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public `https://` origin |
| `CINEVERSE_TICKET_SECRET` | Long random secret; signs QR payloads |
| `CINEVERSE_DB_PATH` | Writable persistent JSON path when no `MONGODB_URI` |
| `CINEVERSE_ADMIN_EMAILS` | Admin/box-office emails |
| `CINEVERSE_DEMO_ENABLED` | `0` to disable shared demo login |
| `CINEVERSE_INSECURE_COOKIE` | leave unset with HTTPS; `1` only for plain-HTTP testing |
| `CINEVERSE_PAYMENT_PROVIDER` | `demo`; real gateways need `lib/payments.ts` wiring |
| `RESEND_API_KEY` / `CINEVERSE_EMAIL_FROM` / `CINEVERSE_NOTIFICATION_WEBHOOK` | production mail/webhook; else `data/outbox` |

Never commit `.env`, tokens, `data/db.json`, `data/outbox`, or the JSON reset
tokens. `.gitignore`, `.dockerignore`, and `.env.example` already reflect this.

## Storage

**JSON fallback (no `MONGODB_URI`):**
- `data/db.json` is created at runtime; `npm run db:reset` wipes it.
- Atomic temp+rename writes protect against partial files but **not**
  concurrent multi-instance deployments.
- Malformed JSON fails loudly (copies `*.corrupt-<ts>.json`, never silently
  wipes). Back up `data/` before upgrades.

**MongoDB Atlas (`MONGODB_URI` set, see Option C):** shared persistent store;
JSON reset commands don't touch Atlas. Requires Atlas network access + a DB
user. Not committed.

