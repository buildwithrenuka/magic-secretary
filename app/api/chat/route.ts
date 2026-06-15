import { NextRequest, NextResponse } from 'next/server';
import { OpenAIAgentsProvider } from '@corsair-dev/mcp';
import { Agent, run, tool } from '@openai/agents';
import { corsair } from '@/src/server/corsair';
import { chatWithAssistant } from '@/lib/ai';
import { matchChatFaq } from '@/lib/chat-faq';
import { buildChatSystemPrompt, isPersonaId } from '@/lib/personas';
import { resolveOpenAiApiKey } from '@/lib/user-ai-settings';

export async function POST(req: NextRequest) {
    const body = await req.json();
    const { message, history, useAgent, persona: personaParam } = body as {
        message: string;
        history?: { role: 'user' | 'assistant'; content: string }[];
        useAgent?: boolean;
        persona?: string;
    };
    const personaId = isPersonaId(personaParam) ? personaParam : undefined;

    if (!message) {
        return NextResponse.json({ error: 'message required' }, { status: 400 });
    }

    const faq = matchChatFaq(message, personaId);
    if (faq) {
        return NextResponse.json({ reply: faq.reply, source: 'faq', intent: faq.intent });
    }

    try {
        const { key } = await resolveOpenAiApiKey();

        if (useAgent && key) {
            const provider = new OpenAIAgentsProvider();
            const tools = provider.build({ corsair, tool });

            const agent = new Agent({
                name: 'magic-secretary',
                model: 'gpt-4o-mini',
                instructions: `${buildChatSystemPrompt(personaId)}
You have access to Corsair tools for Gmail and Google Calendar.
Use list_operations to discover APIs, get_schema for arguments, and run_script to execute.
When sending emails or creating calendar invitations, confirm what you have accomplished.`,
                tools,
            });

            const conversationContext = (history ?? [])
                .map((h) => `${h.role}: ${h.content}`)
                .join('\n');

            const prompt = conversationContext
                ? `${conversationContext}\nuser: ${message}`
                : message;

            const result = await run(agent, prompt);
            return NextResponse.json({
                reply: result.finalOutput ?? 'Done.',
                source: 'agent',
            });
        }

        const reply = await chatWithAssistant(
            [...(history ?? []), { role: 'user', content: message }],
            personaId,
            key,
        );

        return NextResponse.json({ reply, source: 'ai' });
    } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Chat failed';
        return NextResponse.json({ error: errorMsg }, { status: 500 });
    }
}
