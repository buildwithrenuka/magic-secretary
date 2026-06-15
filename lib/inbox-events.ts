import type { UrgencyActionResult } from './types';
import { getInboxNotificationsSince, insertInboxNotification } from '@/lib/inbox-notifications';

export type InboxEvent = {
    type: 'inbox_updated';
    messageIds: string[];
    urgency?: UrgencyActionResult;
};

type InboxEventHub = {
    clients: Set<ReadableStreamDefaultController<Uint8Array>>;
    pollTimers: Map<ReadableStreamDefaultController<Uint8Array>, ReturnType<typeof setInterval>>;
};

const globalHub = globalThis as typeof globalThis & { __inboxEventHub?: InboxEventHub };

function getHub(): InboxEventHub {
    if (!globalHub.__inboxEventHub) {
        globalHub.__inboxEventHub = { clients: new Set(), pollTimers: new Map() };
    }
    return globalHub.__inboxEventHub;
}

function encodeSse(data: InboxEvent, id?: number): Uint8Array {
    const lines = id != null ? `id: ${id}\n` : '';
    return new TextEncoder().encode(`${lines}data: ${JSON.stringify(data)}\n\n`);
}

export async function publishInboxEvent(event: InboxEvent) {
    let notificationId: number | undefined;
    try {
        notificationId = await insertInboxNotification(event);
    } catch (err) {
        console.error('[inbox-events] failed to persist notification', err);
    }

    const payload = encodeSse(event, notificationId);
    for (const client of getHub().clients) {
        try {
            client.enqueue(payload);
        } catch {
            getHub().clients.delete(client);
        }
    }
}

export function subscribeInboxEvents(sinceParam?: string | null): ReadableStream<Uint8Array> {
    let controllerRef: ReadableStreamDefaultController<Uint8Array> | null = null;
    let since = sinceParam ? new Date(sinceParam) : new Date();

    return new ReadableStream({
        start(controller) {
            controllerRef = controller;
            getHub().clients.add(controller);
            controller.enqueue(new TextEncoder().encode(': connected\n\n'));

            const poll = async () => {
                try {
                    const rows = await getInboxNotificationsSince(since);
                    for (const row of rows) {
                        since = row.createdAt;
                        controller.enqueue(encodeSse(row.payload, row.id));
                    }
                } catch {
                    // non-fatal — next poll retries
                }
            };

            const timer = setInterval(() => {
                void poll();
            }, 2500);
            getHub().pollTimers.set(controller, timer);
            void poll();
        },
        cancel() {
            if (controllerRef) {
                getHub().clients.delete(controllerRef);
                const timer = getHub().pollTimers.get(controllerRef);
                if (timer) clearInterval(timer);
                getHub().pollTimers.delete(controllerRef);
            }
        },
    });
}
