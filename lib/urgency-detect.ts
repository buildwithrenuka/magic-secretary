import type { EmailItem, Priority } from './types';

/** Sender put P1 in the subject — the signal we ask for in the away-message. */
export function hasP1SubjectSignal(subject: string): boolean {
    return /\bP1\b/i.test(subject) || /\[P1\]/i.test(subject);
}

export function subjectUrgencySummary(email: EmailItem): string {
    return `P1 flagged in subject. ${email.snippet || email.body.slice(0, 160)}`;
}

export function resolvePriority(subject: string, aiPriority: Priority): Priority {
    if (hasP1SubjectSignal(subject)) return 'P1';
    return aiPriority;
}

export const PRIORITY_LABELS: Record<Priority, string> = {
    P1: 'Burning',
    P2: 'Soon',
    P3: 'Later',
};
