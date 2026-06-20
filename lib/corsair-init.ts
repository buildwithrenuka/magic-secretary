import { setupCorsair } from 'corsair/setup';
import { corsair } from '@/src/server/corsair';
import { requireTenant } from '@/lib/tenant-context';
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

/**
 * Create Corsair account rows (+ DEKs) for a browser session tenant. Multi-tenant
 * setupCorsair skips account provisioning unless tenantId is passed, but OAuth token
 * storage requires the account to exist first — call this before connect/callback.
 */
export async function ensureTenantAccounts(tenantId: string) {
    await ensureCorsairReady();
    await setupCorsair(corsair, { tenantId });
}

export type PluginConnectionState = 'connected' | 'missing_credentials' | 'not_connected';

export type ConnectionStatus = {
    gmail: PluginConnectionState;
    googlecalendar: PluginConnectionState;
    ready: boolean;
};

export async function getConnectionStatus(tenantId = requireTenant()): Promise<ConnectionStatus> {
    await ensureCorsairReady();

    const status = await corsair.manage.connectionStatus.get({ tenantId });

    return {
        gmail: status.gmail ?? 'not_connected',
        googlecalendar: status.googlecalendar ?? 'not_connected',
        ready:
            status.gmail === 'connected' &&
            status.googlecalendar === 'connected',
    };
}

export const CONNECT_PLUGINS = ['gmail', 'googlecalendar'] as const;
export type ConnectPlugin = (typeof CONNECT_PLUGINS)[number];

export function nextPluginToConnect(status: ConnectionStatus): ConnectPlugin | null {
    if (status.gmail !== 'connected') return 'gmail';
    if (status.googlecalendar !== 'connected') return 'googlecalendar';
    return null;
}
