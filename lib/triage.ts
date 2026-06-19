import { analyzeEmail } from './ai';
import type { EmailAnalysis, EmailItem, PersonaId } from './types';
import { saveAnalysis, getCachedAnalysis } from './db';
import { buildRuleAnalysis, needsAiTriage, triageWithRules } from './triage-rules';
import { resolveOpenAiApiKey } from './user-ai-settings';

export type TriageMode = 'inbox' | 'manual';

export type TriageOutcome = {
    analysis: EmailAnalysis | null;
    usedAi: boolean;
    skippedAiReason?: string;
};

function manualNoKeyAnalysis(messageId: string, subject: string): EmailAnalysis {
    return {
        messageId,
        priority: 'P2',
        summaryHinglish:
            'No rule matched this message. Add your OpenAI API key in the sidebar for AI-assisted triage.',
        recommendedAction:
            'Review manually, or ask senders to use P1 in the subject for emergencies while you are away.',
        draftReply: `Dear colleague,\n\nThank you for your note regarding "${subject}". I shall return to you shortly.\n\nWarm regards`,
        calendarSuggestion: null,
        triageSource: 'rule',
    };
}

export type TriageOptions = {
    // When the caller has already resolved the cache (e.g. via a batch lookup),
    // skip the per-email DB round-trip to stay under the Workers subrequest limit.
    skipCacheLookup?: boolean;
};

export async function triageEmail(
    email: EmailItem,
    personaId?: PersonaId | null,
    mode: TriageMode = 'manual',
    opts?: TriageOptions,
): Promise<TriageOutcome> {
    if (!opts?.skipCacheLookup) {
        const cached = await getCachedAnalysis(email.id);
        if (cached) {
            return { analysis: cached, usedAi: cached.triageSource === 'ai' };
        }
    }

    const rule = triageWithRules(email);
    if (rule) {
        const analysis = buildRuleAnalysis(email.id, rule, email);
        await saveAnalysis(analysis);
        return { analysis, usedAi: false };
    }

    const { key } = await resolveOpenAiApiKey();
    const ambiguous = needsAiTriage(email);
    const shouldUseAi = mode === 'manual' ? Boolean(key) : Boolean(key) && ambiguous;

    if (!shouldUseAi) {
        if (mode === 'inbox') {
            return { analysis: null, usedAi: false, skippedAiReason: ambiguous ? 'no-api-key' : 'not-ambiguous' };
        }
        const analysis = manualNoKeyAnalysis(email.id, email.subject);
        await saveAnalysis(analysis);
        return { analysis, usedAi: false, skippedAiReason: key ? 'not-ambiguous' : 'no-api-key' };
    }

    const analysis = await analyzeEmail(
        {
            messageId: email.id,
            subject: email.subject,
            from: email.from,
            body: email.body || email.snippet,
            personaId,
        },
        key!,
    );
    const withMeta: EmailAnalysis = { ...analysis, triageSource: 'ai' };
    await saveAnalysis(withMeta);
    return { analysis: withMeta, usedAi: true };
}

export async function triageInboxBatch(
    emails: EmailItem[],
    personaId?: PersonaId | null,
    opts?: TriageOptions,
): Promise<EmailItem[]> {
    return Promise.all(
        emails.map(async (email) => {
            if (email.analysis) return email;
            const { analysis } = await triageEmail(email, personaId, 'inbox', opts);
            return analysis ? { ...email, analysis } : email;
        }),
    );
}
