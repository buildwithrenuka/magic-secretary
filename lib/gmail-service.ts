import { corsair } from '@/src/server/corsair';
import { ensureCorsairReady, getConnectionStatus } from '@/lib/corsair-init';
import { normalizeGmailMessage, type GmailMessageLike } from './email-utils';
import { getCachedAnalysis } from './db';
import { getDemoEmailById, getDemoEmails, isDemoEmailId } from './demo-emails';
import { isPersonaId, type PersonaId } from './personas';
import { prepareDemoSmsRetries, processInboxUrgency, runUrgencyActions } from './urgency-actions';
import { triageEmail, triageInboxBatch } from './triage';
import type { EmailItem, EmailStats } from './types';

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    return Promise.race([
        promise,
        new Promise<T>((_, reject) =>
            setTimeout(() => reject(new Error('Gmail API timeout — check Corsair auth')), ms),
        ),
    ]);
}

function resolvePersonaForEmail(email: EmailItem, personaId?: PersonaId | null): PersonaId {
    if (email.personaId) return email.personaId;
    if (personaId && isPersonaId(personaId)) return personaId;
    return 'startup-founder';
}

export async function fetchEmails(options?: {
    q?: string;
    maxResults?: number;
    personaId?: PersonaId | 'all';
    demo?: boolean;
}): Promise<{ emails: EmailItem[]; error?: string; demoMode?: boolean; urgency?: import('./types').UrgencyActionResult }> {
    if (options?.demo) {
        return loadDemoInbox(options.personaId);
    }

    try {
        await ensureCorsairReady();

        const listResult = await withTimeout(
            corsair.gmail.api.messages.list({
                userId: 'me',
                maxResults: options?.maxResults ?? 20,
                q: options?.q ?? 'in:inbox',
            }),
            25000,
        );

        const messageIds = listResult.messages?.map((m) => m.id).filter(Boolean) as string[] ?? [];

        const emails: EmailItem[] = await Promise.all(
            messageIds.map(async (id) => {
                try {
                    const msg = await corsair.gmail.api.messages.get({
                        id,
                        format: 'full',
                    }) as GmailMessageLike;

                    const normalized = normalizeGmailMessage(msg);
                    const analysis = await getCachedAnalysis(id);

                    return { ...normalized, analysis: analysis ?? undefined };
                } catch {
                    return null;
                }
            }),
        ).then((results) => results.filter(Boolean) as EmailItem[]);

        let enriched = await triageInboxBatch(emails);
        const urgency = await processInboxUrgency(enriched);

        return {
            emails: enriched,
            urgency: urgency.oooSent || urgency.smsSent || urgency.errors.length ? urgency : undefined,
        };
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch emails';
        const status = await getConnectionStatus().catch(() => null);
        if (status?.gmail === 'connected') {
            return { emails: [], error: message };
        }
        return { ...(await loadDemoInbox(options?.personaId)), error: message };
    }
}

async function loadDemoInbox(personaId?: PersonaId | 'all') {
    let emails = getDemoEmails({ personaId: personaId ?? 'startup-founder' });
    emails = await triageInboxBatch(emails, personaId === 'all' ? undefined : personaId);
    await prepareDemoSmsRetries();
    const urgency = await processInboxUrgency(emails);
    return {
        emails,
        demoMode: true as const,
        urgency: urgency.oooSent || urgency.smsSent || urgency.errors.length ? urgency : undefined,
    };
}

export async function fetchEmailById(id: string): Promise<EmailItem | null> {
    if (isDemoEmailId(id)) {
        const email = getDemoEmailById(id);
        if (!email) return null;
        const cached = await getCachedAnalysis(id);
        return { ...email, analysis: cached ?? email.analysis };
    }

    try {
        await ensureCorsairReady();

        const msg = await corsair.gmail.api.messages.get({
            id,
            format: 'full',
        }) as GmailMessageLike;
        const normalized = normalizeGmailMessage(msg);
        const analysis = await getCachedAnalysis(id);
        return { ...normalized, analysis: analysis ?? undefined };
    } catch {
        return getDemoEmailById(id);
    }
}

export type AnalyzeResult = {
    email: EmailItem;
    urgency?: import('./types').UrgencyActionResult;
    usedAi?: boolean;
    triageSource?: 'rule' | 'ai';
};

export async function analyzeEmailById(
    id: string,
    personaId?: PersonaId | null,
): Promise<AnalyzeResult | null> {
    const email = await fetchEmailById(id);
    if (!email) return null;

    const effectivePersona = resolvePersonaForEmail(email, personaId);
    const { analysis, usedAi } = await triageEmail(email, effectivePersona, 'manual');
    if (!analysis) {
        return { email, usedAi: false };
    }

    const emailWithAnalysis = { ...email, analysis };
    const urgency = await runUrgencyActions(emailWithAnalysis, analysis);
    return {
        email: emailWithAnalysis,
        urgency,
        usedAi,
        triageSource: analysis.triageSource,
    };
}

export async function getEmailStats(emails: EmailItem[]): Promise<EmailStats> {
    return {
        total: emails.length,
        unread: emails.filter((e) => e.isUnread).length,
        p1: emails.filter((e) => e.analysis?.priority === 'P1').length,
        p2: emails.filter((e) => e.analysis?.priority === 'P2').length,
        p3: emails.filter((e) => e.analysis?.priority === 'P3').length,
    };
}

export async function bulkModifyEmails(
    ids: string[],
    action: 'markRead' | 'markUnread' | 'archive' | 'trash',
) {
    const realIds = ids.filter((id) => !isDemoEmailId(id));
    if (!realIds.length) return;

    await ensureCorsairReady();

    const modifyMap: Record<string, { addLabelIds?: string[]; removeLabelIds?: string[] }> = {
        markRead: { removeLabelIds: ['UNREAD'] },
        markUnread: { addLabelIds: ['UNREAD'] },
        archive: { removeLabelIds: ['INBOX'] },
    };

    if (action === 'trash') {
        await Promise.all(realIds.map((id) => corsair.gmail.api.messages.trash({ id })));
        return;
    }

    const mods = modifyMap[action];
    if (realIds.length === 1) {
        await corsair.gmail.api.messages.modify({ id: realIds[0], ...mods });
    } else {
        await corsair.gmail.api.messages.batchModify({ ids: realIds, ...mods });
    }
}
