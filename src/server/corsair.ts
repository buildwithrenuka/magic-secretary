import 'dotenv/config';
import { Pool } from 'pg';
import { createCorsair } from 'corsair';
import { gmail } from '@corsair-dev/gmail';
import { googlecalendar } from '@corsair-dev/googlecalendar';
import { gmailWebhookHooks } from '@/lib/gmail-webhook-hooks';
import { getDatabaseConnectionString } from '@/lib/database-url';
import { getAppBaseUrl } from '@/lib/url';

let pool: Pool | undefined;

function getPool(): Pool {
    if (!pool) {
        pool = new Pool({
            connectionString: getDatabaseConnectionString(),
            max: 5,
            connectionTimeoutMillis: 15_000,
            idleTimeoutMillis: 30_000,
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

const appUrl = getAppBaseUrl();

export const corsair = createCorsair({
    plugins: [gmail({ webhookHooks: gmailWebhookHooks }), googlecalendar()],
    database: db,
    kek: process.env.CORSAIR_KEK!,
    multiTenancy: false,
    connect: {
        baseUrl: `${appUrl}/connect`,
        redirectUri: `${appUrl}/api/connect/callback`,
    },
});

export function getOAuthRedirectUri() {
    return `${appUrl}/api/connect/callback`;
}

export const DEFAULT_TENANT = 'default';
