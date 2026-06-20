import type {
    GmailContext,
    GmailWebhookPayload,
    MessageDeletedEvent,
    MessageLabelChangedEvent,
    MessageReceivedEvent,
} from '@corsair-dev/gmail';
import type { WebhookRequest } from 'corsair/core';
import { enqueueGmailPush } from '@/lib/inbox-queue';

type GmailPushPayload = GmailWebhookPayload<
    MessageReceivedEvent | MessageDeletedEvent | MessageLabelChangedEvent
>;

export const gmailWebhookHooks = {
    messageChanged: {
        before: async (ctx: GmailContext, request: WebhookRequest<GmailPushPayload>) => {
            try {
                const tenantId = (ctx as { tenantId?: string }).tenantId;
                await enqueueGmailPush(request, tenantId);
            } catch (err) {
                console.error('[gmail-webhook]', err);
            }
            return { ctx, args: request, continue: false as const };
        },
    },
};
