import { handleGmailWebhookPush } from '@/lib/gmail-push-handler';

export type GmailPushQueueMessage = {
    encoded: string;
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
export async function enqueueGmailPush(request: { payload?: { message?: { data?: string } } }) {
    const encoded = request.payload?.message?.data;
    if (!encoded) return;

    const queue = getInboxQueue();
    if (queue) {
        await queue.send({ encoded });
        return;
    }

    await handleGmailWebhookPush(null, request);
}

export async function processInboxQueueBatch(
    batch: QueueBatch,
    _env: unknown,
    _ctx: unknown,
) {
    for (const message of batch.messages) {
        try {
            await handleGmailWebhookPush(null, {
                payload: { message: { data: message.body.encoded } },
            });
            message.ack();
        } catch (err) {
            console.error('[inbox-queue] message failed', err);
            message.retry();
        }
    }
}
