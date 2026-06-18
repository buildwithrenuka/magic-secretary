<div align="center">

# ✨ Magic Secretary

### Escalation-aware AI inbox & calendar for people who can't afford to miss the email that matters.

Rules-first Gmail triage **(P1 / P2 / P3)** · draft replies · Google Calendar · out-of-office auto-replies · **SMS alerts** when critical mail lands.

[![Live](https://img.shields.io/badge/live-magicsecretary.online-6366f1?style=for-the-badge)](https://magicsecretary.online)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=next.js)](https://nextjs.org)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com)
[![Corsair](https://img.shields.io/badge/Built%20on-Corsair-0ea5e9?style=for-the-badge)](https://corsair.dev)

[**Live app**](https://magicsecretary.online) · [Why Corsair](#-why-corsair) · [Quickstart](#-local-development) · [Deploy](#-deploy-to-cloudflare)

</div>

---

## 🚀 What it does

| | Feature |
|---|---|
| 📥 | **Connect Gmail + Google Calendar** through a one-click Google OAuth flow |
| 🚦 | **Urgency triage** — every thread sorted into P1 / P2 / P3 by operational rules first, AI only when needed |
| ✍️ | **Draft replies & in-app assistant** to clear the inbox faster |
| 📱 | **SMS alerts** (Twilio) when a P1 email lands while you're out of office |
| 🎭 | **Demo mode** with industry personas — explore it without a Google account |
| 💳 | **Billing** via Razorpay + an **admin analytics** dashboard |

---

## 🧭 Why Corsair

We weighed building Gmail OAuth, token refresh, encryption, and API wrappers ourselves against using [Corsair](https://corsair.dev). **We chose Corsair** because this POC needed secure Google integrations *fast* — without reinventing credential plumbing.

<details open>
<summary><b>✅ Benefits</b></summary>

<br>

| Benefit | How it helps this project |
|--------|---------------------------|
| **OAuth out of the box** | `generateOAuthUrl` / `processOAuthCallback` handle the full Gmail + Calendar connect flow — no custom state machine or token exchange. |
| **Encrypted token storage** | Refresh tokens and secrets are stored encrypted in Postgres using a KEK (`CORSAIR_KEK`). No bespoke crypto layer. |
| **Plugin model** | `@corsair-dev/gmail` and `@corsair-dev/googlecalendar` expose typed helpers (`corsair.gmail.api.messages.list`, …) instead of raw REST. |
| **Webhook support** | Gmail Pub/Sub push is wired through `processWebhook` + Gmail hooks — push notifications without a custom verification stack. |
| **Single Postgres schema** | `setupCorsair` creates integration/account tables so connection status and multi-plugin auth stay consistent. |
| **POC velocity** | We spent product time on triage rules, urgency SMS, and UI — not OAuth edge cases (`invalid_grant`, token rotation, scope drift). |

</details>

<details>
<summary><b>⚖️ Trade-offs</b></summary>

<br>

| Downside | Impact |
|----------|--------|
| **Framework coupling** | Core flows depend on Corsair's APIs/schema; breaking changes require migration work. |
| **Less control over OAuth UX** | Redirect URLs, state signing, and plugin chaining follow Corsair conventions. |
| **Postgres required** | Corsair expects a real DB (`pg` + Cloudflare Hyperdrive in prod). Not a fit for SQLite-only serverless without adaptation. |
| **Learning curve** | Devs must learn the plugin model, `setupCorsair`, key managers, and webhook hooks. |
| **Young ecosystem** | Fewer examples than rolling your own `googleapis` + Passport; debugging sometimes means reading source. |
| **Bundle / runtime constraints** | `corsair`, `pg`, and plugins must be `serverExternalPackages` and tested on Workers (Hyperdrive, `nodejs_compat`). |

</details>

<details>
<summary><b>🆚 Alternatives we passed on</b></summary>

<br>

| Alternative | Why not for this POC |
|-------------|----------------------|
| **Raw `googleapis` + custom DB** | Full control, but weeks on OAuth, encryption, refresh, and webhook verification before any features. |
| **Nango / Paragon / unified APIs** | Great for many integrations, but adds a hosted dependency + cost. Corsair keeps data in our own Postgres. |
| **Firebase / Supabase Auth only** | Solves sign-in, not Gmail API access or encrypted refresh-token storage for server-side mail ops. |
| **IMAP / app passwords** | Fragile, poor UX, incompatible with modern Google security policies. |

</details>

> **Summary:** Corsair trades some flexibility for speed and security defaults. For an inbox product holding long-lived Gmail tokens and calling Google APIs from a Worker, that trade-off was worth it.

---

## 🛠️ Tech stack

| Layer | Choice |
|-------|--------|
| **Framework** | Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS |
| **Integrations** | Corsair + `@corsair-dev/gmail` + `@corsair-dev/googlecalendar` |
| **Database** | PostgreSQL (`pg`) · **Cloudflare Hyperdrive** in production |
| **Deploy** | OpenNext + Cloudflare Workers (`wrangler`) |
| **AI** | OpenAI (optional user key, or server fallback) |
| **SMS / Payments** | Twilio · Razorpay |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U[User] -->|OAuth| C[Corsair]
    C -->|encrypted tokens| PG[(PostgreSQL)]
    G[Gmail API] -->|Pub/Sub push| WH[/webhook/]
    WH --> Q[[Inbox Events Queue]]
    Q --> T[Triage rules]
    T -->|AI fallback| AI[OpenAI]
    T -->|P1 + OOO| SMS[Twilio SMS]
    T --> DB[(Hyperdrive → Postgres)]
    subgraph Cloudflare Worker
        WH
        Q
        T
        CRON[Daily cron 06:00]
    end
    CRON -->|renew watch| G
```

---

## 📁 Project structure

```text
app/                    # Next.js routes (pages + API)
  api/connect/          # Google OAuth start + callback
  api/emails/           # Inbox fetch, drafts, bulk actions
  api/webhook/          # Gmail Pub/Sub push receiver
  privacy/  terms/      # Legal pages (Google verification)
components/             # UI (Dashboard, landing, onboarding)
lib/                    # Gmail service, triage, urgency, analytics
src/server/corsair.ts   # Corsair instance + Postgres pool
worker/index.ts         # Cloudflare Worker (queues, cron, OpenNext)
wrangler.jsonc          # Worker config (Hyperdrive, queues, cron)
scripts/deploy-cloudflare.ps1
```

**Branding assets:** app icon `app/icon.svg` · Apple icon `app/apple-icon.svg` · logo component `components/ui/LogoMarks.tsx`.
For Google OAuth branding, export `app/icon.svg` as a **120×120 PNG** and upload in Google Cloud Console.

---

## 💻 Local development

**Prerequisites:** Node.js 20+ · a PostgreSQL database · a Google Cloud OAuth client (Web application).

```bash
npm install
cp .env.example .env          # fill in the variables below
cp .dev.vars.example .dev.vars  # optional, for wrangler preview
npm run dev
```

Open **http://localhost:3000** 🎉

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

## ☁️ Deploy to Cloudflare

```bash
npx wrangler login
npm run deploy:cf
```

> `deploy:cf` uploads secrets from `.env`, sets the Hyperdrive local connection string **for the build**, then deploys the Worker.
> ⚠️ Don't run `npm run deploy` directly on Windows without that var — the build fails with *"no local hyperdrive connection string"*.

<details>
<summary><b>📋 Production checklist</b></summary>

<br>

1. **Hyperdrive** — configured in `wrangler.jsonc` (Postgres proxy for Workers)
2. **Queue** — `npx wrangler queues create magic-secretary-inbox-events` (first time only)
3. **Secrets** — `GOOGLE_CLIENT_*`, `CORSAIR_KEK`, `DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, …
4. **Google OAuth** — add production redirect URI: `https://<your-worker-subdomain>.workers.dev/api/connect/callback`
5. **Legal pages** — Privacy: `/privacy` · Terms: `/terms`

</details>

<details>
<summary><b>🌐 Custom domain (required for Google OAuth verification)</b></summary>

<br>

Google **does not accept** `*.workers.dev` as your homepage — Cloudflare owns that domain, so Search Console verification fails with *"homepage URL is not registered to you"*.

Use your verified domain (`magicsecretary.online`):

1. **Cloudflare Dashboard** → ensure the `magicsecretary.online` zone is on your account (nameservers pointed to Cloudflare)
2. **Workers** → `magic-secretary` → custom domains are defined in `wrangler.jsonc` (`magicsecretary.online` + `www`)
3. **[Google Search Console](https://search.google.com/search-console)** → add `https://magicsecretary.online` → verify via DNS
4. **Google Cloud Console** → OAuth consent screen → **Authorized domains** → `magicsecretary.online`
5. Update **all** OAuth URLs to `https://magicsecretary.online` (see table below)
6. Set the secret and redeploy:
   ```bash
   echo "https://magicsecretary.online" | npx wrangler secret put NEXT_PUBLIC_APP_URL
   npm run deploy:cf
   ```

</details>

### Google verification URLs

| Field | URL |
|-------|-----|
| Application home page | `https://magicsecretary.online` |
| Privacy policy | `https://magicsecretary.online/privacy` |
| Terms of service | `https://magicsecretary.online/terms` |
| OAuth redirect URI | `https://magicsecretary.online/api/connect/callback` |
| Authorized domain | `magicsecretary.online` |
| Authorized JavaScript origin | `https://magicsecretary.online` |

Also add `https://www.magicsecretary.online` as origin/redirect if you use the `www` subdomain.

> **Testing mode (no full verification yet):** keep the app in **Testing**, add test users — sign-in works for listed users without publishing.

---

## 📜 Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Local Next.js dev server (port 3000) |
| `npm run build` | Production build |
| `npm run deploy` | OpenNext build + Cloudflare deploy |
| `npm run deploy:cf` | Secrets sync + deploy (PowerShell) |
| `npm run preview` | Local Cloudflare preview |
| `npm run agent` | Run CLI agent (`agent.ts`) |

---

## 📄 License

Private POC — see the repository owner for terms.

<div align="center">
<br>
Built with ❤️ on <a href="https://corsair.dev">Corsair</a> · <a href="https://magicsecretary.online">magicsecretary.online</a>
</div>
