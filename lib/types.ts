import type { PersonaId } from './personas';

export type Priority = 'P1' | 'P2' | 'P3';

export type { PersonaId };

export type CalendarSuggestion = {
    title: string;
    attendee: string;
    start: string;
    end: string;
    description: string;
};

export type EmailAnalysis = {
    messageId: string;
    priority: Priority;
    summaryHinglish: string;
    recommendedAction: string;
    draftReply: string;
    calendarSuggestion?: CalendarSuggestion | null;
    /** rule = pattern match (no tokens); ai = OpenAI was called */
    triageSource?: 'rule' | 'ai';
    triageRuleId?: string;
};

export type EmailItem = {
    id: string;
    threadId?: string;
    subject: string;
    from: string;
    fromEmail: string;
    to?: string;
    snippet: string;
    body: string;
    date: string;
    isUnread: boolean;
    labelIds?: string[];
    analysis?: EmailAnalysis;
    /** Demo fixture metadata */
    personaId?: PersonaId;
    scenarioTitle?: string;
};

export type EmailStats = {
    total: number;
    unread: number;
    p1: number;
    p2: number;
    p3: number;
};

export type ChatMessage = {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
    meta?: { source?: 'faq' };
};

export type BulkAction = 'markRead' | 'markUnread' | 'archive' | 'trash' | 'analyze';

export type NavSection = 'inbox' | 'calendar' | 'chat';

export type CalendarEventItem = {
    id: string;
    summary: string;
    start: string;
    end: string;
    attendees?: string[];
    location?: string;
    htmlLink?: string;
};

export type Toast = {
    id: string;
    message: string;
    type: 'success' | 'error' | 'info';
};

export type ReminderStatus = 'pending' | 'done' | 'dismissed';

export type Reminder = {
    id: string;
    emailId: string | null;
    subject: string;
    note: string;
    remindAt: string;
    status: ReminderStatus;
    notifiedAt: string | null;
    createdAt: string;
};

export type UrgencyActionResult = {
    oooSent?: boolean;
    oooSentCount?: number;
    oooSimulated?: boolean;
    smsSent?: boolean;
    smsSentCount?: number;
    smsSimulated?: boolean;
    errors: string[];
};
