# Magic Secretary

**Escalation-aware AI inbox & calendar** — rules-first Gmail triage (P1 / P2 / P3), draft replies, Google Calendar integration, out-of-office auto-replies, and SMS alerts when critical mail lands.

Built on [Corsair](https://corsair.dev) for OAuth, encrypted credential storage, and Gmail / Google Calendar APIs.

**Production:** https://magicsecretary.online

---

## What this app does

- Connects **Gmail** and **Google Calendar** via Google OAuth
- Prioritizes inbox threads by operational urgency (P1 / P2 / P3)
- Drafts replies and runs an in-app assistant
- Sends **SMS alerts** for P1 mail when out-of-office (Twilio)
- Supports **demo mode** with industry personas (no Google account required)
- Billing via **Razorpay**; admin analytics dashboard

---

## Why we use Corsair

We evaluated building Gmail OAuth, token refresh, encryption, and API wrappers ourselves versus using Corsair. **We chose Corsair** because this POC needed to ship Google integrations quickly without reinventing secure credential plumbing.

### Benefits of Corsair

| Benefit | How it helps this project |
|--------|---------------------------|
| **OAuth out of the box** | `generateOAuthUrl` / `processOAuthCallback` handle the full Gmail + Calendar connect flow — no custom state machine or token exchange code. |
| **Encrypted token storage** | Refresh tokens and secrets are stored encrypted in Postgres using a KEK (`CORSAIR_KEK`). We don't maintain our own crypto layer for OAuth credentials. |
| **Plugin model** | `@corsair-dev/gmail` and `@corsair-dev/googlecalendar` expose typed API helpers (`corsair.gmail.api.messages.list`, etc.) instead of raw REST everywhere. |
| **Webhook support** | Gmail Pub/Sub push is wired through `processWebhook` and `@corsair-dev/gmail` hooks — push notifications without a bespoke verification stack. |
| **Single Postgres schema** | `setupCorsair` creates integration/account tables (`corsair_accounts`, etc.) so connection status and multi-plugin auth stay consistent. |
| **Faster POC velocity** | We focused product time on triage rules, urgency SMS, and UI — not on OAuth edge cases (`invalid_grant`, token rotation, scope drift). |

### Downsides / trade-offs

| Downside | Impact on this project |
|----------|------------------------|
| **Framework coupling** | Core flows depend on Corsair's APIs and schema. Upgrades or breaking changes in `corsair` / `@corsair-dev/*` require migration work. |
| **Less control over OAuth UX** | Redirect URLs, state signing, and plugin chaining follow Corsair conventions. Fine for our use case; harder if we need exotic multi-tenant or custom IdP flows. |
| **Postgres required** | Corsair expects a real database (we use `pg` + Cloudflare Hyperdrive in production). Not a fit for serverless SQLite-only deployments without adaptation. |
| **Learning curve** | Developers must understand Corsair's plugin model, `setupCorsair`, key managers, and webhook hooks — not just Next.js + Google APIs. |
| **Young ecosystem** | Fewer Stack Overflow answers and examples than rolling your own `googleapis` + Passport setup. Debugging sometimes means reading Corsair source. |
| **Bundle / runtime constraints** | Packages like `corsair`, `pg`, and plugins must be marked `serverExternalPackages` in Next.js and tested on Cloudflare Workers (Hyperdrive, `nodejs_compat`). |

### Why we preferred Corsair over alternatives

| Alternative | Why we didn't pick it for this POC |
|-------------|-------------------------------------|
| **Raw `googleapis` + custom DB** | Full control, but weeks of work on OAuth, encryption, refresh logic, and webhook verification before any product features. |
| **Nango / Paragon / unified APIs** | Good for many integrations; adds a hosted dependency and cost. Corsair keeps data in our Postgres and fits our self-hosted Cloudflare deployment. |
| **Firebase / Supabase Auth only** | Solves sign-in, not Gmail API access or encrypted refresh-token storage for server-side mail operations. |
| **IMAP / app passwords** | Fragile, poor UX, and incompatible with modern Google security policies for a consumer-facing product. |

**Summary:** Corsair traded some flexibility for speed and security defaults. For an inbox product that must hold long-lived Gmail tokens and call Google APIs from a Worker, that trade-off was worth it.

---

## Tech stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **Integrations:** Corsair + `@corsair-dev/gmail` + `@corsair-dev/googlecalendar`
- **Database:** PostgreSQL (`pg`); **Cloudflare Hyperdrive** in production
- **Deploy:** OpenNext + Cloudflare Workers (`wrangler`)
- **AI:** OpenAI (optional user key or server fallback)
- **SMS:** Twilio · **Payments:** Razorpay

---

## Project structure

```
app/                    # Next.js routes (pages + API)
  api/connect/          # Google OAuth start + callback
  api/emails/           # Inbox fetch, drafts, bulk actions
  privacy/  terms/      # Legal pages (Google verification)
components/             # UI (Dashboard, landing, onboarding)
lib/                    # Gmail service, triage, urgency, analytics
src/server/corsair.ts   # Corsair instance + Postgres pool
worker/index.ts         # Cloudflare Worker (queues, cron, OpenNext)
wrangler.jsonc          # Worker config (Hyperdrive, queues, cron)
scripts/deploy-cloudflare.ps1
```

### Logo & branding assets

| Asset | Location |
|-------|----------|
| App icon (SVG) | `app/icon.svg` |
| Apple icon | `app/apple-icon.svg` |
| Logo component (SVG in code) | `components/ui/LogoMarks.tsx` |

For Google OAuth branding, export `app/icon.svg` as a **120×120 PNG** and upload in Google Cloud Console.

---

## Local development

### Prerequisites

- Node.js 20+
- PostgreSQL database
- Google Cloud OAuth client (Web application)

### Setup

```bash
npm install
cp .env.example .env
# Fill in .env — see variables below
cp .dev.vars.example .dev.vars   # optional, for wrangler preview

npm run dev
```

Open http://localhost:3000

### Required environment variables

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres connection string |
| `CORSAIR_KEK` | Master key for Corsair encryption (`openssl rand -base64 32`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth app credentials |
| `NEXT_PUBLIC_APP_URL` | Public app URL (e.g. `http://localhost:3000`) |

See `.env.example` for optional Twilio, Razorpay, OpenAI, admin, and Gmail Pub/Sub settings.

### Google OAuth (local)

In [Google Cloud Console](https://console.cloud.google.com/apis/credentials):

- **Authorized JavaScript origins:** `http://localhost:3000`
- **Authorized redirect URIs:** `http://localhost:3000/api/connect/callback`

---

## Deploy to Cloudflare

```bash
npx wrangler login
npm run deploy:cf
```

`deploy:cf` uploads secrets from `.env`, sets the Hyperdrive local connection string for the build, and deploys the Worker.

### Production checklist

1. **Hyperdrive** — configured in `wrangler.jsonc` (Postgres proxy for Workers)
2. **Queue** — `npx wrangler queues create magic-secretary-inbox-events` (first time only)
3. **Secrets** — `GOOGLE_CLIENT_*`, `CORSAIR_KEK`, `DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, etc.
4. **Google OAuth** — add production redirect URI:
   ```
   https://<your-worker-subdomain>.workers.dev/api/connect/callback
   ```
5. **Legal pages** — Privacy: `/privacy` · Terms: `/terms`

### Custom domain (required for Google OAuth verification)

Google **does not accept** `*.workers.dev` as your homepage — Cloudflare owns that domain, so Search Console verification fails with *"homepage URL is not registered to you"*.

Use your verified domain (`magicsecretary.online`):

1. **Cloudflare Dashboard** → ensure `magicsecretary.online` zone is on your account (nameservers pointed to Cloudflare)
2. **Workers** → `magic-secretary` → custom domains are defined in `wrangler.jsonc` (`magicsecretary.online` + `www`)
3. **[Google Search Console](https://search.google.com/search-console)** → add `https://magicsecretary.online` → verify via DNS
4. **Google Cloud Console** → OAuth consent screen → **Authorized domains** → `magicsecretary.online`
5. Update **all** OAuth URLs to `https://magicsecretary.online` (see table below)
6. Set secret and redeploy:
   ```bash
   echo "https://magicsecretary.online" | npx wrangler secret put NEXT_PUBLIC_APP_URL
   npm run deploy:cf
   ```

---

## Google verification URLs

| Field | URL |
|-------|-----|
| Application home page | `https://magicsecretary.online` |
| Privacy policy | `https://magicsecretary.online/privacy` |
| Terms of service | `https://magicsecretary.online/terms` |
| OAuth redirect URI | `https://magicsecretary.online/api/connect/callback` |
| Authorized domain | `magicsecretary.online` |
| Authorized JavaScript origin | `https://magicsecretary.online` |

Also add `https://www.magicsecretary.online` as origin/redirect if you use the `www` subdomain.

**Testing mode (no full verification yet):** keep the app in **Testing**, add test users — sign-in works for listed users without publishing.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Local Next.js dev server (port 3000) |
| `npm run build` | Production build |
| `npm run deploy` | OpenNext build + Cloudflare deploy |
| `npm run deploy:cf` | Secrets sync + deploy (PowerShell) |
| `npm run preview` | Local Cloudflare preview |
| `npm run agent` | Run CLI agent (`agent.ts`) |

---

## License

Private POC — see repository owner for terms.
