import { Pool } from 'pg';
import { createCorsair } from 'corsair';
import { gmail } from '@corsair-dev/gmail';
import { googlecalendar } from '@corsair-dev/googlecalendar';
import { gmailWebhookHooks } from '@/lib/gmail-webhook-hooks';
import { getDatabaseConnectionString } from '@/lib/database-url';
import { getAppBaseUrl } from '@/lib/url';
import type { NextRequest } from 'next/server';

let pool: Pool | undefined;

function getPool(): Pool {
    if (!pool) {
        pool = new Pool({
            connectionString: getDatabaseConnectionString(),
            max: 2,
            connectionTimeoutMillis: 15_000,
            idleTimeoutMillis: 10_000,
        });
        // Cloudflare Workers hibernate between requests, so idle TCP sockets get
        // dropped. Without this handler, pg emits an unhandled 'error' event that
        // crashes the Worker (Error 1101). Swallow it — the next query reconnects.
        pool.on('error', (err) => {
            console.warn('[pg pool] idle client error (will reconnect):', err.message);
        });
    }
    return pool;
}

/** Lazy pool — first query resolves Hyperdrive / DATABASE_URL on Cloudflare Workers. */
export const db: Pool = new Proxy({} as Pool, {
    get(_target, prop) {
        const value = Reflect.get(getPool(), prop) as unknown;
        return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(getPool()) : value;
    },
});

const corsairBaseUrl = getAppBaseUrl();

export const corsair = createCorsair({
    plugins: [gmail({ webhookHooks: gmailWebhookHooks }), googlecalendar()],
    database: db,
    kek: process.env.CORSAIR_KEK!,
    multiTenancy: false,
    connect: {
        baseUrl: `${corsairBaseUrl}/connect`,
        redirectUri: `${corsairBaseUrl}/api/connect/callback`,
    },
});

export function getOAuthRedirectUri(req?: Pick<NextRequest, 'headers'> | { headers: Headers }) {
    return `${getAppBaseUrl(req)}/api/connect/callback`;
}

export const DEFAULT_TENANT = 'default';
