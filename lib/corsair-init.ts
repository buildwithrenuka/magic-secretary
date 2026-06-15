import { setupCorsair } from 'corsair/setup';
import { corsair, DEFAULT_TENANT } from '@/src/server/corsair';
import { ensureGmailPubSubTopicConfigured } from '@/lib/gmail-watch';

let ready = false;

/** One-time Corsair DB + Google OAuth app credentials (developer env vars, not user-facing). */
export async function ensureCorsairReady(tenantId = DEFAULT_TENANT) {
    if (ready) return;

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    const credentials: Record<string, Record<string, string>> = {};
    if (clientId && clientSecret) {
        credentials.gmail = { client_id: clientId, client_secret: clientSecret };
        credentials.googlecalendar = { client_id: clientId, client_secret: clientSecret };
    }

    await setupCorsair(corsair, { tenantId, credentials });
    await ensureGmailPubSubTopicConfigured().catch((err) => {
        console.warn('[corsair-init] Gmail Pub/Sub topic not configured:', err);
    });
    ready = true;
}

export type PluginConnectionState = 'connected' | 'missing_credentials' | 'not_connected';

export type ConnectionStatus = {
    gmail: PluginConnectionState;
    googlecalendar: PluginConnectionState;
    ready: boolean;
};

export async function getConnectionStatus(tenantId = DEFAULT_TENANT): Promise<ConnectionStatus> {
    await ensureCorsairReady(tenantId);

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
