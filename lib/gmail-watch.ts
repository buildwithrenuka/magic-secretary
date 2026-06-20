import { corsair, tenantCorsair } from '@/src/server/corsair';
import { ensureCorsairReady } from '@/lib/corsair-init';
import { markWatchRenewed, saveHistoryId } from '@/lib/gmail-push-state';
import { requireTenant } from '@/lib/tenant-context';

export function getGmailPubSubTopic(): string | undefined {
    return process.env.GMAIL_PUBSUB_TOPIC?.trim() || undefined;
}

export async function ensureGmailPubSubTopicConfigured() {
    const topic = getGmailPubSubTopic();
    if (!topic) return false;

    await ensureCorsairReady();
    const keys = corsair.keys.gmail as { set_topic_id?: (value: string) => Promise<void> };
    if (typeof keys.set_topic_id === 'function') {
        await keys.set_topic_id(topic);
    }
    return true;
}

/** Register Gmail push watch (requires GMAIL_PUBSUB_TOPIC). Renews on each connect. */
export async function ensureGmailWatch(): Promise<{ ok: boolean; error?: string }> {
    const topic = getGmailPubSubTopic();
    if (!topic) {
        return { ok: false, error: 'GMAIL_PUBSUB_TOPIC not set' };
    }

    try {
        await ensureGmailPubSubTopicConfigured();

        const gmailKeys = tenantCorsair().gmail.keys as {
            get_access_token?: () => Promise<string | null>;
        };
        const accessToken = await gmailKeys.get_access_token?.();
        if (!accessToken) {
            return { ok: false, error: 'Gmail not connected' };
        }

        const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/watch', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                topicName: topic,
                labelIds: ['INBOX'],
                labelFilterBehavior: 'include',
            }),
        });

        if (!res.ok) {
            const text = await res.text();
            return { ok: false, error: `Gmail watch failed (${res.status}): ${text.slice(0, 200)}` };
        }

        const tenantId = requireTenant();
        const data = (await res.json()) as { historyId?: string };
        if (data.historyId) {
            await saveHistoryId(data.historyId, tenantId);
        }
        await markWatchRenewed(tenantId);

        return { ok: true };
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Gmail watch failed';
        return { ok: false, error: message };
    }
}
