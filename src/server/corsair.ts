import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';
import { createCorsair } from 'corsair';
import { gmail } from '@corsair-dev/gmail';
import { googlecalendar } from '@corsair-dev/googlecalendar';
import { gmailWebhookHooks } from '@/lib/gmail-webhook-hooks';
import { getDatabaseConnectionString } from '@/lib/database-url';
import { getCanonicalAppBaseUrl } from '@/lib/url';
import { requireTenant } from '@/lib/tenant-context';
import type { NextRequest } from 'next/server';

/**
 * Postgres access for Cloudflare Workers, scoped to a single request.
 *
 * Workers do not allow I/O (TCP sockets) to persist across requests: a connection
 * opened during one request is dead on the next, so a long-lived global pool hands
 * out stale sockets that hang for the full connect timeout (Error 1101). Opening a
 * brand-new client for every individual query is safe but disastrously slow — an
 * inbox load fires ~10+ queries and each fresh session-mode connection costs ~0.5s,
 * which also exhausts Hyperdrive's connection limit under `Promise.all` fan-out (503s).
 *
 * The fix: one small `Pool` per request, keyed by the Cloudflare execution context.
 * All queries within a request reuse those few warm connections (fast), while a new
 * request always gets a fresh pool (never a hibernated socket). Pools are closed when
 * the request finishes via `ctx.waitUntil`, and the WeakMap lets the entry be GC'd.
 */
function newPool(): Pool {
    const pool = new Pool({
        connectionString: getDatabaseConnectionString(),
        max: 6,
        connectionTimeoutMillis: 10_000,
        idleTimeoutMillis: 1_000,
        allowExitOnIdle: true,
        // Safety net so a wedged query surfaces as an error instead of letting the
        // Workers runtime kill the whole request (Error 1101).
        query_timeout: 20_000,
        statement_timeout: 20_000,
    });
    // A dropped socket emits an 'error' event on idle clients; without a listener pg
    // throws an unhandled error that crashes the Worker. Swallow it — pg discards the
    // broken client and the next checkout opens a fresh one.
    pool.on('error', (err) => {
        console.warn('[pg pool] idle client error (discarded):', err.message);
    });
    return pool;
}

const poolByRequest = new WeakMap<object, Pool>();
let fallbackPool: Pool | undefined;

function getCloudflareCtx(): object | undefined {
    try {
        const { getCloudflareContext } = require('@opennextjs/cloudflare') as {
            getCloudflareContext: () => { ctx?: object };
        };
        return getCloudflareContext().ctx;
    } catch {
        return undefined;
    }
}

function getPool(): Pool {
    const ctx = getCloudflareCtx();
    // Outside the Workers runtime (e.g. plain `next dev`) reuse one module-level pool;
    // there is no per-request hibernation problem there.
    if (!ctx) {
        if (!fallbackPool) fallbackPool = newPool();
        return fallbackPool;
    }

    const existing = poolByRequest.get(ctx);
    if (existing) return existing;

    const pool = newPool();
    poolByRequest.set(ctx, pool);
    // The pool is not ended explicitly: there is no reliable "request finished" hook,
    // and ending early would break later queries in the same request. Instead the short
    // idleTimeout + allowExitOnIdle let pg close connections ~1s after the last query,
    // and the per-request WeakMap guarantees a hibernated socket is never handed to the
    // next invocation (which always builds its own pool from a fresh ctx).
    return pool;
}

function query<R extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
): Promise<QueryResult<R>> {
    return getPool().query<R>(text, params as unknown[] | undefined);
}

function connect(): Promise<PoolClient> {
    return getPool().connect();
}

/** pg.Pool-compatible surface backed by a per-request connection pool. */
export const db: Pool = {
    query,
    connect,
    end: async () => {},
    on() {
        return db;
    },
} as unknown as Pool;

const baseUrl = getCanonicalAppBaseUrl();

export const corsair = createCorsair({
    plugins: [gmail({ webhookHooks: gmailWebhookHooks }), googlecalendar()],
    database: db,
    kek: process.env.CORSAIR_KEK!,
    // Multi-tenant: every browser session is its own tenant, so one user's connected
    // Gmail/Calendar tokens are never visible to another. Plugin APIs are reached through
    // `corsair.withTenant(tenantId)` — see `tenantCorsair()` below.
    multiTenancy: true,
    connect: {
        baseUrl: `${baseUrl}/connect`,
        redirectUri: `${baseUrl}/api/connect/callback`,
    },
});

/**
 * Tenant-scoped Corsair client for the current request (resolved from the session cookie via
 * AsyncLocalStorage). Use this for every `gmail.*` / `googlecalendar.*` data call so it reads
 * the right user's tokens. Integration-level helpers (`corsair.keys`, `corsair.manage`) and
 * OAuth (`generateOAuthUrl` / `processOAuthCallback`) stay on the root `corsair`.
 */
export function tenantCorsair(tenantId?: string) {
    return corsair.withTenant(tenantId ?? requireTenant());
}

export function getOAuthRedirectUri(_req?: Pick<NextRequest, 'headers'> | { headers: Headers }) {
    // Must match createCorsair({ connect: { redirectUri } }) and Google Console exactly.
    return `${getCanonicalAppBaseUrl()}/api/connect/callback`;
}

export const DEFAULT_TENANT = 'default';
