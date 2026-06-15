import OpenAI from 'openai';
import type { CalendarSuggestion, EmailAnalysis, Priority, PersonaId } from './types';
import { buildAnalyzeSystemPrompt, buildChatSystemPrompt } from './personas';
import { resolveOpenAiApiKey } from './user-ai-settings';

const ANALYSIS_SCHEMA = {
    type: 'object' as const,
    properties: {
        priority: { type: 'string', enum: ['P1', 'P2', 'P3'] },
        summaryHinglish: { type: 'string' },
        recommendedAction: { type: 'string' },
        draftReply: { type: 'string' },
        calendarSuggestion: {
            type: ['object', 'null'],
            properties: {
                title: { type: 'string' },
                attendee: { type: 'string' },
                start: { type: 'string', description: 'ISO 8601 datetime' },
                end: { type: 'string', description: 'ISO 8601 datetime' },
                description: { type: 'string' },
            },
            required: ['title', 'attendee', 'start', 'end', 'description'],
            additionalProperties: false,
        },
    },
    required: ['priority', 'summaryHinglish', 'recommendedAction', 'draftReply', 'calendarSuggestion'],
    additionalProperties: false,
};

function client(apiKey: string) {
    return new OpenAI({ apiKey });
}

export async function analyzeEmail(
    params: {
        subject: string;
        from: string;
        body: string;
        messageId: string;
        personaId?: PersonaId | null;
    },
    apiKey: string,
): Promise<EmailAnalysis> {
    const fallback: EmailAnalysis = {
        messageId: params.messageId,
        priority: 'P2',
        summaryHinglish: 'Analysis unavailable at this moment. Please review the message directly.',
        recommendedAction: 'Read the correspondence and respond at your discretion.',
        draftReply: `Dear colleague,\n\nThank you for your note regarding "${params.subject}". I shall return to you shortly with a considered reply.\n\nWarm regards`,
        calendarSuggestion: null,
    };

    try {
        const response = await client(apiKey).chat.completions.create({
            model: 'gpt-4o-mini',
            response_format: {
                type: 'json_schema',
                json_schema: {
                    name: 'email_analysis',
                    strict: true,
                    schema: ANALYSIS_SCHEMA,
                },
            },
            messages: [
                {
                    role: 'system',
                    content: buildAnalyzeSystemPrompt(params.personaId),
                },
                {
                    role: 'user',
                    content: `From: ${params.from}\nSubject: ${params.subject}\n\n${params.body.slice(0, 4000)}`,
                },
            ],
            temperature: 0.3,
        });

        const content = response.choices[0]?.message?.content;
        if (!content) return fallback;

        const parsed = JSON.parse(content) as Omit<EmailAnalysis, 'messageId'> & {
            calendarSuggestion?: CalendarSuggestion | null;
        };

        return {
            messageId: params.messageId,
            priority: parsed.priority as Priority,
            summaryHinglish: parsed.summaryHinglish,
            recommendedAction: parsed.recommendedAction,
            draftReply: parsed.draftReply,
            calendarSuggestion: parsed.calendarSuggestion ?? null,
        };
    } catch {
        return fallback;
    }
}

export async function chatWithAssistant(
    messages: { role: 'user' | 'assistant'; content: string }[],
    personaId?: PersonaId | null,
    apiKey?: string | null,
): Promise<string> {
    const resolved = apiKey ? { key: apiKey, source: 'user' as const } : await resolveOpenAiApiKey();
    if (!resolved.key) {
        return 'Add your OpenAI API key in the sidebar to use the assistant. Rule-based triage works without AI.';
    }

    const response = await client(resolved.key).chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
            {
                role: 'system',
                content: buildChatSystemPrompt(personaId),
            },
            ...messages,
        ],
        temperature: 0.6,
    });

    return response.choices[0]?.message?.content ?? 'Something went awry. Please try once more.';
}

/** @deprecated Use chatWithAssistant */
export const chatInHinglish = chatWithAssistant;
