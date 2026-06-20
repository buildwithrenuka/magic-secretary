import { NextRequest, NextResponse } from 'next/server';
import { tenantCorsair } from '@/src/server/corsair';
import { withTenantSession } from '@/lib/session';
import { chatWithAssistant } from '@/lib/ai';
import { matchChatFaq } from '@/lib/chat-faq';
import { tryChatSkill } from '@/lib/chat-skills';
import { buildChatSystemPrompt, isPersonaId } from '@/lib/personas';
import { resolveOpenAiApiKey } from '@/lib/user-ai-settings';

/**
 * Run the OpenAI Agents SDK (Corsair MCP tools) path. These packages use dynamic code
 * generation (new Function/eval) at module-eval time, which the Cloudflare Workers
 * runtime forbids — importing them at the top level crashed every request with
 * "Code generation from strings disallowed". They are loaded lazily here and the caller
 * falls back to the plain chat completion if this path is unavailable in the runtime.
 */
async function runAgent(
    message: string,
    history: { role: 'user' | 'assistant'; content: string }[] | undefined,
    personaId: Parameters<typeof buildChatSystemPrompt>[0],
): Promise<string> {
    const { OpenAIAgentsProvider } = await import('@corsair-dev/mcp');
    const { Agent, run, tool } = await import('@openai/agents');

    const provider = new OpenAIAgentsProvider();
    const tools = provider.build({ corsair: tenantCorsair(), tool });

    const agent = new Agent({
        name: 'magic-secretary',
        model: 'gpt-4o-mini',
        instructions: `${buildChatSystemPrompt(personaId)}
You have access to Corsair tools for Gmail and Google Calendar.
Use list_operations to discover APIs, get_schema for arguments, and run_script to execute.
When sending emails or creating calendar invitations, confirm what you have accomplished.`,
        tools,
    });

    const conversationContext = (history ?? []).map((h) => `${h.role}: ${h.content}`).join('\n');
    const prompt = conversationContext ? `${conversationContext}\nuser: ${message}` : message;

    const result = await run(agent, prompt);
    return result.finalOutput ?? 'Done.';
}

export async function POST(req: NextRequest) {
    return withTenantSession(req, async () => {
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

    // Mailbox stats, calendar lookups, and meeting scheduling are answered from real
    // data with deterministic parsing — no OpenAI key required.
    try {
        const skill = await tryChatSkill(message, personaId);
        if (skill) {
            return NextResponse.json({ reply: skill.reply, source: skill.source });
        }
    } catch (err) {
        console.warn('[api/chat] skill failed, continuing:', err);
    }

    const ADD_KEY_MESSAGE =
        'For more advanced operations — drafting replies, summarising your inbox, scheduling, and multi-step tasks — please add your OpenAI API key in the sidebar → **OpenAI API key**. Product questions here are always answered for free, no key required.';

    try {
        const { key } = await resolveOpenAiApiKey();

        // No key configured at all → guide the user to add one instead of erroring.
        if (!key) {
            return NextResponse.json({ reply: ADD_KEY_MESSAGE, source: 'needs-key' });
        }

        if (useAgent && key) {
            try {
                const reply = await runAgent(message, history, personaId);
                return NextResponse.json({ reply, source: 'agent' });
            } catch (agentErr) {
                // The Agents SDK can be unavailable in the Workers runtime (eval ban).
                // Fall back to a plain chat completion so the assistant still answers.
                console.warn('[api/chat] agent path failed, falling back to direct chat:', agentErr);
            }
        }

        const reply = await chatWithAssistant(
            [...(history ?? []), { role: 'user', content: message }],
            personaId,
            key,
        );

        return NextResponse.json({ reply, source: 'ai' });
    } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Chat failed';
        console.error('[api/chat]', err);

        // A missing/invalid/expired key or exhausted quota shouldn't look like a crash —
        // tell the user to add a working key (the same guidance as the no-key case).
        if (/\b(401|api key|api_key|incorrect api key|invalid_api_key|unauthorized|quota|insufficient_quota|429)\b/i.test(errorMsg)) {
            return NextResponse.json({ reply: ADD_KEY_MESSAGE, source: 'needs-key' });
        }

        return NextResponse.json({ error: errorMsg }, { status: 500 });
    }
    });
}
