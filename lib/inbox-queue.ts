import { handleGmailWebhookPush } from '@/lib/gmail-push-handler';
import { DEFAULT_TENANT } from '@/src/server/corsair';

export type GmailPushQueueMessage = {
    encoded: string;
    tenantId?: string;
};

type QueueMessage = {
    body: GmailPushQueueMessage;
    ack(): void;
    retry(): void;
};

type QueueBatch = {
    messages: QueueMessage[];
};

function getInboxQueue(): { send: (body: GmailPushQueueMessage) => Promise<void> } | null {
    try {
        const { getCloudflareContext } = require('@opennextjs/cloudflare') as {
            getCloudflareContext: () => {
                env: { INBOX_EVENTS_QUEUE?: { send: (body: GmailPushQueueMessage) => Promise<void> } };
            };
        };
        return getCloudflareContext().env.INBOX_EVENTS_QUEUE ?? null;
    } catch {
        return null;
    }
}

/** Fast webhook path: enqueue push payload or process inline when no queue binding (local dev). */
export async function enqueueGmailPush(
    request: { payload?: { message?: { data?: string } } },
    tenantId?: string,
) {
    const encoded = request.payload?.message?.data;
    if (!encoded) return;

    const tenant = tenantId ?? DEFAULT_TENANT;
    const queue = getInboxQueue();
    if (queue) {
        await queue.send({ encoded, tenantId: tenant });
        return;
    }

    await handleGmailWebhookPush(tenant, request);
}

export async function processInboxQueueBatch(
    batch: QueueBatch,
    _env: unknown,
    _ctx: unknown,
) {
    for (const message of batch.messages) {
        try {
            await handleGmailWebhookPush(message.body.tenantId ?? DEFAULT_TENANT, {
                payload: { message: { data: message.body.encoded } },
            });
            message.ack();
        } catch (err) {
            console.error('[inbox-queue] message failed', err);
            message.retry();
        }
    }
}
