import type { EmailItem, Priority } from './types';

export type RuleTriageResult = {
    priority: Priority;
    ruleId: string;
    summaryHinglish: string;
    recommendedAction: string;
};

const P1_SUBJECT_PATTERNS = [
    /^\s*\[?\s*P1\s*\]?\s*[:|\-–—]/i,
    /^\s*P1\s+/i,
    /^\s*(CRITICAL|URGENT|EMERGENCY|CODE\s*BLUE)\b/i,
];

const P3_SUBJECT_PATTERNS = [
    /newsletter/i,
    /unsubscribe/i,
    /digest/i,
    /weekly\s+roundup/i,
    /no[-\s]?reply/i,
];

const P3_FROM_PATTERNS = [
    /noreply@/i,
    /no-reply@/i,
    /newsletter@/i,
    /notifications@/i,
    /mailer-daemon@/i,
];

const AMBIGUOUS_URGENT_PATTERN = /\b(urgent|critical|emergency|asap|immediately|cannot\s+wait|life[-\s]?threatening)\b/i;

export function subjectHasP1Escalation(subject: string): boolean {
    return P1_SUBJECT_PATTERNS.some((re) => re.test(subject));
}

export function triageWithRules(
    email: Pick<EmailItem, 'subject' | 'from' | 'fromEmail' | 'body' | 'snippet'>,
): RuleTriageResult | null {
    const subject = email.subject ?? '';
    const fromEmail = email.fromEmail ?? '';

    if (P1_SUBJECT_PATTERNS.some((re) => re.test(subject))) {
        const viaP1 = /P1/i.test(subject);
        return {
            priority: 'P1',
            ruleId: viaP1 ? 'subject-p1-token' : 'subject-critical-keyword',
            summaryHinglish: viaP1
                ? 'Sender used P1 in the subject — treat as critical priority.'
                : `Subject indicates urgency (${subject.slice(0, 80)}) — treat as critical.`,
            recommendedAction: 'Review now. Notify on-call if you are away and SMS is enabled.',
        };
    }

    if (
        P3_SUBJECT_PATTERNS.some((re) => re.test(subject)) ||
        P3_FROM_PATTERNS.some((re) => re.test(fromEmail))
    ) {
        return {
            priority: 'P3',
            ruleId: 'newsletter-or-automated',
            summaryHinglish: 'Looks like a newsletter or automated notice — low urgency.',
            recommendedAction: 'Skim when you have time, or archive.',
        };
    }

    return null;
}

/** True when rules could not decide but content smells urgent — worth one AI call if user has a key. */
export function needsAiTriage(
    email: Pick<EmailItem, 'subject' | 'body' | 'snippet' | 'from' | 'fromEmail'>,
): boolean {
    if (triageWithRules(email)) return false;
    const text = `${email.subject}\n${email.body || email.snippet}`.slice(0, 2000);
    return AMBIGUOUS_URGENT_PATTERN.test(text);
}

export function buildRuleAnalysis(
    messageId: string,
    rule: RuleTriageResult,
    email: Pick<EmailItem, 'subject' | 'from'>,
) {
    const draftReply =
        rule.priority === 'P1'
            ? `Dear ${email.from},\n\nThank you for your urgent message regarding "${email.subject}". I am giving this immediate attention.\n\nRegards`
            : `Dear ${email.from},\n\nThank you for your note regarding "${email.subject}". I shall return to you shortly.\n\nWarm regards`;

    return {
        messageId,
        priority: rule.priority,
        summaryHinglish: rule.summaryHinglish,
        recommendedAction: rule.recommendedAction,
        draftReply,
        calendarSuggestion: null as null,
        triageSource: 'rule' as const,
        triageRuleId: rule.ruleId,
    };
}
