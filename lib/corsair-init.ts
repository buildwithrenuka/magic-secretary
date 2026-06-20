import { setupCorsair } from 'corsair/setup';
import { corsair, db, tenantCorsair } from '@/src/server/corsair';
import { requireTenant, runWithTenant } from '@/lib/tenant-context';
import { ensureGmailPubSubTopicConfigured } from '@/lib/gmail-watch';

let ready = false;

/**
 * One-time, tenant-independent setup: registers the shared Google OAuth *app* credentials
 * (developer env vars) at the integration level. Per-user account tokens are provisioned
 * later during each session's OAuth callback, so this runs once per isolate.
 */
export async function ensureCorsairReady() {
    if (ready) return;

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    const credentials: Record<string, Record<string, string>> = {};
    if (clientId && clientSecret) {
        credentials.gmail = { client_id: clientId, client_secret: clientSecret };
        credentials.googlecalendar = { client_id: clientId, client_secret: clientSecret };
    }

    // Multi-tenant + integration-only credentials → no tenantId (shared app credentials).
    await setupCorsair(corsair, { credentials });
    await ensureGmailPubSubTopicConfigured().catch((err) => {
        console.warn('[corsair-init] Gmail Pub/Sub topic not configured:', err);
    });
    ready = true;
}

export const CONNECT_PLUGINS = ['gmail', 'googlecalendar'] as const;
export type ConnectPlugin = (typeof CONNECT_PLUGINS)[number];

const PROVISION_ATTEMPTS = 5;
const PROVISION_DELAY_MS = 400;

type TenantKeys = {
    get_dek?: () => Promise<string>;
    issue_new_dek?: () => Promise<string>;
};

/** Broken shells (dek IS NULL) block setupCorsair and OAuth — remove before reprovisioning. */
async function removeBrokenAccountShells(tenantId: string) {
    await db.query(
        `DELETE FROM corsair_accounts a
         USING corsair_integrations i
         WHERE a.integration_id = i.id
           AND a.tenant_id = $1
           AND i.name = ANY($2::text[])
           AND a.dek IS NULL`,
        [tenantId, CONNECT_PLUGINS],
    );
    await db.query(
        `DELETE FROM corsair_accounts a
         WHERE a.id IN (
           SELECT id FROM (
             SELECT a2.id,
                    ROW_NUMBER() OVER (
                      PARTITION BY a2.tenant_id, a2.integration_id
                      ORDER BY (a2.dek IS NOT NULL) DESC, a2.created_at DESC
                    ) AS rn
             FROM corsair_accounts a2
             JOIN corsair_integrations i ON i.id = a2.integration_id
             WHERE a2.tenant_id = $1 AND i.name = ANY($2::text[])
           ) ranked WHERE rn > 1
         )`,
        [tenantId, CONNECT_PLUGINS],
    );
}

async function issueMissingDeks(tenantId: string) {
    await runWithTenant(tenantId, async () => {
        for (const plugin of CONNECT_PLUGINS) {
            try {
                const keys =
                    plugin === 'gmail'
                        ? (tenantCorsair().gmail.keys as TenantKeys)
                        : (tenantCorsair().googlecalendar.keys as TenantKeys);
                if (typeof keys.get_dek === 'function') {
                    try {
                        await keys.get_dek();
                        continue;
                    } catch {
                        // account exists but has no DEK yet
                    }
                }
                if (typeof keys.issue_new_dek === 'function') {
                    await keys.issue_new_dek();
                }
            } catch (err) {
                console.warn(`[corsair-init] issue DEK for ${plugin} failed:`, err);
            }
        }
    });
}

/** True when every plugin has an account row with an issued DEK (ready for OAuth token storage). */
async function tenantAccountsReady(tenantId: string): Promise<boolean> {
    return runWithTenant(tenantId, async () => {
        for (const plugin of CONNECT_PLUGINS) {
            try {
                const client = tenantCorsair();
                const keys =
                    plugin === 'gmail'
                        ? (client.gmail.keys as TenantKeys)
                        : (client.googlecalendar.keys as TenantKeys);
                if (typeof keys.get_dek !== 'function') return false;
                await keys.get_dek();
            } catch {
                return false;
            }
        }
        return true;
    });
}

/**
 * Create Corsair account rows (+ DEKs) for a browser session tenant. Multi-tenant
 * setupCorsair skips account provisioning unless tenantId is passed, but OAuth token
 * storage requires the account to exist first — call this before connect/callback.
 *
 * Retries on Hyperdrive read-after-write lag so provisioning is visible before OAuth.
 */
export async function ensureTenantAccounts(tenantId: string) {
    await ensureCorsairReady();
    for (let attempt = 0; attempt < PROVISION_ATTEMPTS; attempt++) {
        await removeBrokenAccountShells(tenantId);
        await setupCorsair(corsair, { tenantId });
        await issueMissingDeks(tenantId);
        if (await tenantAccountsReady(tenantId)) return;
        await new Promise((r) => setTimeout(r, PROVISION_DELAY_MS * (attempt + 1)));
    }
    throw new Error(
        `Could not provision Corsair accounts for tenant "${tenantId}". Check database connectivity and retry.`,
    );
}

export type PluginConnectionState = 'connected' | 'missing_credentials' | 'not_connected';

export type ConnectionStatus = {
    gmail: PluginConnectionState;
    googlecalendar: PluginConnectionState;
    ready: boolean;
};

type OAuthKeys = {
    get_refresh_token?: () => Promise<string | null>;
    get_access_token?: () => Promise<string | null>;
};

/** Encrypted OAuth fields persisted on the account row (Hyperdrive-safe fallback). */
async function accountRowHasOAuthConfig(tenantId: string, plugin: ConnectPlugin): Promise<boolean> {
    const result = await db.query<{ has_config: boolean }>(
        `SELECT (a.config IS NOT NULL AND a.config::text <> '{}') AS has_config
         FROM corsair_accounts a
         JOIN corsair_integrations i ON i.id = a.integration_id
         WHERE a.tenant_id = $1 AND i.name = $2 AND a.dek IS NOT NULL
         LIMIT 1`,
        [tenantId, plugin],
    );
    return Boolean(result.rows[0]?.has_config);
}

/** True when OAuth tokens are readable from the account (required for Gmail/Calendar API calls). */
async function pluginHasOAuthTokens(tenantId: string, plugin: ConnectPlugin): Promise<boolean> {
    return runWithTenant(tenantId, async () => {
        try {
            const client = tenantCorsair();
            const keys =
                plugin === 'gmail'
                    ? (client.gmail.keys as OAuthKeys)
                    : (client.googlecalendar.keys as OAuthKeys);

            const refresh = await keys.get_refresh_token?.();
            if (refresh?.trim()) return true;

            const access = await keys.get_access_token?.();
            return Boolean(access?.trim());
        } catch (err) {
            console.warn(`[corsair-init] token read failed (${plugin}, ${tenantId}):`, err);
            return false;
        }
    });
}

/** Hyperdrive can lag after token writes — retry until tokens are decryptable, not just present in DB. */
export async function waitForPluginTokens(
    tenantId: string,
    plugin: ConnectPlugin,
    attempts = 24,
): Promise<boolean> {
    let sawDbWrite = false;
    for (let i = 0; i < attempts; i++) {
        if (await pluginHasOAuthTokens(tenantId, plugin)) return true;
        if (await accountRowHasOAuthConfig(tenantId, plugin)) sawDbWrite = true;
        await new Promise((r) => setTimeout(r, 300 * (i + 1)));
    }
    if (sawDbWrite) {
        console.error(
            `[corsair-init] OAuth wrote ${plugin} config for ${tenantId} but tokens are not readable — check CORSAIR_KEK matches between deploy and database.`,
        );
    }
    return false;
}

export async function getConnectionStatus(tenantId = requireTenant()): Promise<ConnectionStatus> {
    await ensureCorsairReady();

    const base = await corsair.manage.connectionStatus.get({ tenantId });

    const gmail =
        base.gmail === 'missing_credentials'
            ? 'missing_credentials'
            : (await pluginHasOAuthTokens(tenantId, 'gmail'))
              ? 'connected'
              : 'not_connected';

    const googlecalendar =
        base.googlecalendar === 'missing_credentials'
            ? 'missing_credentials'
            : (await pluginHasOAuthTokens(tenantId, 'googlecalendar'))
              ? 'connected'
              : 'not_connected';

    return {
        gmail,
        googlecalendar,
        ready: gmail === 'connected' && googlecalendar === 'connected',
    };
}

export function nextPluginToConnect(status: ConnectionStatus): ConnectPlugin | null {
    if (status.gmail !== 'connected') return 'gmail';
    if (status.googlecalendar !== 'connected') return 'googlecalendar';
    return null;
}
