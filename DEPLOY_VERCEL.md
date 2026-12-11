# Deploying to Vercel

This app is a **Vite SPA + Nitro server APIs + Neon (Postgres + Auth)**.
The project is already configured for Vercel:

- `nitro.config.ts` uses `preset: "vercel"` — `npm run build` emits
  `.vercel/output/` (static SPA + serverless functions for `/api/*`).
- `vercel.json` rewrites non-API paths to `index.html` (SPA routing) and
  leaves `/api/*` to the Nitro functions.
- `.env.example` lists the required environment variables.

## Option A — Git integration (recommended)

Every push to `main` auto-deploys.

1. **Push this repo to GitHub** (GitHub → New repository → upload/push).
   Make sure `.env.local` is **not** committed — it's gitignored, and
   `.gitignore` now also covers `.env*` and `.vercel/`.
2. **Create the Vercel project**: [vercel.com/new](https://vercel.com/new)
   → import the GitHub repo.
3. **Framework preset**: Vercel auto-detects Vite. Confirm:
   - Build Command: `pnpm run build`
   - Output Directory: **leave blank** (Nitro's vercel preset writes
     `.vercel/output` itself; do not point this at `dist`)
   - Install Command: `pnpm install --frozen-lockfile`

   These commands are also pinned in `vercel.json` (`installCommand` /
   `buildCommand`), which takes precedence over the dashboard settings —
   so the dashboard fields can be left blank. This repo uses pnpm
   (`pnpm-lock.yaml` is committed, and `package.json` pins
   `packageManager: pnpm@10.33.0`). Do **not** use `npm install`: npm
   ignores the pnpm lockfile, re-resolves versions from scratch, and can
   fail with `ERESOLVE` peer-dependency errors (e.g. `next-themes` vs
   React 19). And never leave the Install Command blank in the dashboard
   without the `vercel.json` pin — a blank override makes Vercel skip
   installation entirely, and the build then fails with
   `vite: command not found`. A `.npmrc` with `legacy-peer-deps=true` is
   committed as a safety net if npm is ever used.
4. **Add environment variables** (Project → Settings → Environment
   Variables), for **Production** (and Preview if you want PR previews
   to work):
   - `DATABASE_URL` — your Neon connection string
     (Neon console → your project → Connection details)
   - `NEON_AUTH_BASE_URL` — your Neon Auth base URL
     (same values as your local `.env.local`)
5. **Deploy**. Vercel runs `npm run build`, which produces the static
   SPA plus one serverless function handling all `/api/*` routes.

## Option B — Vercel CLI

```bash
npm i -g vercel
vercel link          # connect this folder to a Vercel project
vercel env add DATABASE_URL production
vercel env add NEON_AUTH_BASE_URL production
vercel --prod        # production deploy
```

## After deploying — verify

1. Open your `*.vercel.app` URL — the menu should load (this hits
   `GET /api/menu`).
2. Place a test order end-to-end (menu → cart → checkout).
3. Sign in at `/auth` and open the Owner Dashboard — this exercises the
   `/api/auth/*` proxy and the owner-protected APIs.
4. Check **Vercel → Project → Logs** if anything 500s; the usual cause
   is a missing env var.

## Notes & gotchas

- **Database**: Vercel does not host the database — the app talks to
  Neon over the connection string in `DATABASE_URL`. The schema already
  exists in your Neon project; no migration step is needed to deploy.
- **Preview deployments** need the same env vars enabled for the
  Preview environment, otherwise API calls fail there.
- **Custom domain**: Project → Settings → Domains. Auth cookies are
  same-origin (proxied through `/api/auth`), so no extra config needed.
- **Function limits**: the Hobby plan caps function duration at 10s —
  fine for this app's queries. Neon serverless driver is HTTP-based, so
  there are no connection-pool exhaustion issues.
- **Local dev is unchanged**: `npm run dev` still works as before; the
  vercel preset only affects production builds.
