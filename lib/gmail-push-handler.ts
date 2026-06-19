import { decodePubSubMessage } from '@corsair-dev/gmail';
import { tenantCorsair } from '@/src/server/corsair';
import { runWithTenant } from '@/lib/tenant-context';
import { ensureCorsairReady } from '@/lib/corsair-init';
import { listAddedMessageIds } from '@/lib/gmail-history-api';
import {
    filterUnseenMessageIds,
    getStoredHistoryId,
    markMessagesSeen,
    saveHistoryId,
} from '@/lib/gmail-push-state';
import { getGmailPubSubTopic } from '@/lib/gmail-watch';
import { normalizeGmailMessage, type GmailMessageLike } from '@/lib/email-utils';
import { publishInboxEvent } from '@/lib/inbox-events';
import { triageEmail } from '@/lib/triage';
import { runUrgencyActions } from '@/lib/urgency-actions';
import type { EmailItem, UrgencyActionResult } from '@/lib/types';

function mergeUrgency(parts: UrgencyActionResult[]): UrgencyActionResult | undefined {
    const merged: UrgencyActionResult = { errors: [] };
    let oooCount = 0;
    let smsCount = 0;

    for (const part of parts) {
        if (part.oooSent) {
            oooCount += part.oooSentCount ?? 1;
            if (part.oooSimulated) merged.oooSimulated = true;
        }
        if (part.smsSent) {
            smsCount += part.smsSentCount ?? 1;
            if (part.smsSimulated) merged.smsSimulated = true;
        }
        merged.errors.push(...part.errors);
    }

    if (oooCount > 0) {
        merged.oooSent = true;
        merged.oooSentCount = oooCount;
    }
    if (smsCount > 0) {
        merged.smsSent = true;
        merged.smsSentCount = smsCount;
    }

    if (!merged.oooSent && !merged.smsSent && !merged.errors.length) return undefined;
    return merged;
}

async function fetchInboxMetadataMessage(id: string): Promise<EmailItem | null> {
    const msg = (await tenantCorsair().gmail.api.messages.get({
        id,
        format: 'metadata',
        metadataHeaders: ['Subject', 'From', 'To'],
    })) as GmailMessageLike;

    if (!msg.labelIds?.includes('INBOX')) return null;

    const normalized = normalizeGmailMessage(msg);
    const { analysis } = await triageEmail(normalized, null, 'inbox');
    return analysis ? { ...normalized, analysis } : normalized;
}

export async function handleGmailWebhookPush(
    tenantId: string,
    request: { payload?: { message?: { data?: string } } },
) {
    return runWithTenant(tenantId, () => processGmailWebhookPush(request));
}

async function processGmailWebhookPush(
    request: { payload?: { message?: { data?: string } } },
) {
    if (!getGmailPubSubTopic()) return;

    const encoded = request.payload?.message?.data;
    if (!encoded) return;

    await ensureCorsairReady();

    const push = decodePubSubMessage(encoded);
    const pushHistoryId = push.historyId;
    if (!pushHistoryId) return;

    const gmailKeys = tenantCorsair().gmail.keys as {
        get_access_token?: () => Promise<string | null>;
    };
    const accessToken = await gmailKeys.get_access_token?.();
    if (!accessToken) return;

    const storedHistoryId = await getStoredHistoryId();
    if (!storedHistoryId) {
        await saveHistoryId(pushHistoryId);
        return;
    }

    let messageIds: string[] = [];
    let latestHistoryId = pushHistoryId;

    try {
        const history = await listAddedMessageIds(accessToken, storedHistoryId);
        messageIds = history.messageIds;
        if (history.latestHistoryId) latestHistoryId = history.latestHistoryId;
    } catch (err) {
        console.error('[gmail-push] history.list failed — resetting cursor', err);
        await saveHistoryId(pushHistoryId);
        return;
    }

    await saveHistoryId(latestHistoryId);

    const unseenIds = await filterUnseenMessageIds(messageIds);
    if (!unseenIds.length) return;

    const processedIds: string[] = [];
    const urgencyParts: UrgencyActionResult[] = [];

    for (const id of unseenIds) {
        try {
            const email = await fetchInboxMetadataMessage(id);
            if (!email) continue;

            processedIds.push(id);

            if (email.analysis) {
                const urgency = await runUrgencyActions(email, email.analysis);
                urgencyParts.push(urgency);
            }
        } catch (err) {
            console.warn(`[gmail-push] skipped message ${id}:`, err);
        }
    }

    if (processedIds.length) {
        await markMessagesSeen(processedIds);
    }

    if (!processedIds.length) return;

    const urgency = mergeUrgency(urgencyParts);
    await publishInboxEvent({
        type: 'inbox_updated',
        messageIds: processedIds,
        urgency,
    });
}
