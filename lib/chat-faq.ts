import type { PersonaId } from '@/lib/personas';
import { PERSONA_LIST } from '@/lib/personas';
import { copy } from '@/lib/copy';

const A = copy.app;

export type ChatFaqMatch = {
    reply: string;
    intent: string;
};

type FaqRule = {
    id: string;
    /** Higher wins when multiple rules match. */
    weight: number;
    test: (normalized: string, raw: string) => boolean;
    reply: (ctx: { personaId?: PersonaId }) => string;
};

function normalize(text: string): string {
    return text
        .toLowerCase()
        .trim()
        .replace(/['']/g, "'")
        .replace(/\s+/g, ' ');
}

/** Action requests (draft mail, search inbox) should use AI/agent, not FAQ. */
function looksLikeActionTask(normalized: string): boolean {
    if (/\b(how|what is|where|help me|can i|do i)\b/.test(normalized)) return false;
    return /^(send|draft|write|compose|reply to|schedule|book|find|search|show me|list|get my|create|email)\b/.test(
        normalized,
    );
}

const FAQ_RULES: FaqRule[] = [
    {
        id: 'greeting',
        weight: 3,
        test: (n) =>
            n.length <= 40 &&
            /^(hi|hello|hey|hola|namaste|good (morning|afternoon|evening)|yo)\b/.test(n),
        reply: () =>
            `${A.companionGreeting}\n\nFor product questions (priorities, Gmail setup, demo mode), ask here — no AI needed. For drafting mail or calendar actions, describe the task and I'll use AI when required.`,
    },
    {
        id: 'capabilities',
        weight: 4,
        test: (n) =>
            /\b(what can you do|what do you do|help me|how can you help|your capabilities|features)\b/.test(
                n,
            ),
        reply: () =>
            `I can help you:\n• Understand P1 / P2 / P3 priority labels\n• Connect Gmail and Google Calendar\n• Use demo mode and industry personas\n• Set reminders, bulk actions, and SMS alerts\n• Know when AI vs rule-based triage is used\n\nFor drafting replies, searching mail, or scheduling meetings, ask specifically — I'll use AI for those.`,
    },
    {
        id: 'priorities',
        weight: 5,
        test: (n) =>
            /\b(p1|p2|p3)\b/.test(n) ||
            /\b(priority|priorities|priority score|priority label|urgent vs)\b/.test(n),
        reply: () =>
            `Priority labels:\n• **${A.priorityLabels.P1} (P1)** — ${A.priorityLabels.title.P1}\n• **${A.priorityLabels.P2} (P2)** — ${A.priorityLabels.title.P2}\n• **${A.priorityLabels.P3} (P3)** — ${A.priorityLabels.title.P3}\n\nMost inbox sorting uses rules first; AI is used only when classification is unclear or you run manual analysis.`,
    },
    {
        id: 'connect-gmail',
        weight: 5,
        test: (n) =>
            /\b(connect|link|setup|sign in|login|oauth)\b/.test(n) &&
            /\b(gmail|google mail|email account|inbox)\b/.test(n) &&
            !/\b(calendar|cal)\b/.test(n),
        reply: () =>
            `To connect **Gmail**:\n1. Open **Inbox** (or go to /welcome if new)\n2. Click **Sign in with Google**\n3. Approve Gmail permissions on the consent screen\n\nCalendar is a separate step after Gmail connects. If OAuth fails, check that your Google app redirect URL matches your site URL + \`/api/connect/callback\`.`,
    },
    {
        id: 'connect-calendar',
        weight: 5,
        test: (n) =>
            /\b(connect|link|setup|grant|enable)\b/.test(n) &&
            /\b(calendar|google calendar|meeting|events)\b/.test(n),
        reply: () =>
            `${A.calendarConnectBody}\n\nOpen the **Calendar** tab in the sidebar, or complete onboarding — after Gmail, you'll be prompted for Calendar access. Events from the last 30 days appear once connected.`,
    },
    {
        id: 'demo-persona',
        weight: 4,
        test: (n) =>
            /\b(demo mode|demo data|sample (email|scenario)|24 scenario)\b/.test(n) ||
            /\b(persona|industry profile|use case)\b/.test(n),
        reply: ({ personaId }) => {
            const names = PERSONA_LIST.map((p) => `• ${p.label} — ${p.tagline}`).join('\n');
            const current = personaId ? A.personaLabels[personaId] : null;
            return `**Demo mode** loads ${A.demoBadge.toLowerCase()} without live Gmail.\n\n**Personas** in the sidebar:\n${names}\n\n${current ? `Current profile: **${current}**.` : 'Pick a persona to filter sample threads.'} Toggle demo mode off when your Gmail is connected.`;
        },
    },
    {
        id: 'api-key',
        weight: 4,
        test: (n) =>
            /\b(openai|api key|gpt|ai key|token)\b/.test(n) &&
            /\b(add|set|where|need|require|key)\b/.test(n),
        reply: () =>
            `${A.aiKey.policy}\n\nAdd your key in the **sidebar → OpenAI API key**. Without a key, rule-based triage still works; chat and ambiguous analysis need a key.`,
    },
    {
        id: 'draft-analyze',
        weight: 4,
        test: (n) =>
            /\bhow\b/.test(n) &&
            /\b(draft|reply|analyze|analysis|triage)\b/.test(n) &&
            /\b(email|message|inbox|thread)\b/.test(n),
        reply: () =>
            `**Analyze:** Select a message → click **Analyze** (or press **A**).\n**Draft:** After analysis → **Reply** (or **R**) → edit in the draft panel → **Send**.\n\nRule-based triage runs first; AI is used when patterns are unclear or you force analysis with a key configured.`,
    },
    {
        id: 'shortcuts',
        weight: 4,
        test: (n) => /\b(shortcut|keyboard|hotkey|key bind)\b/.test(n),
        reply: () =>
            `Keyboard shortcuts (when not typing in a field):\n• **A** — analyze selected email\n• **R** — open draft reply\n• **C** — open calendar invite\n• **Esc** — close draft or calendar modal`,
    },
    {
        id: 'reminders-bulk',
        weight: 3,
        test: (n) => /\b(reminder|follow up|snooze)\b/.test(n),
        reply: () =>
            `Open a message → use **Set reminder** to follow up later. Due reminders appear in the bar above your inbox.`,
    },
    {
        id: 'bulk',
        weight: 3,
        test: (n) => /\b(bulk|multi select|select all|archive all)\b/.test(n),
        reply: () =>
            `Select messages with checkboxes → use the bulk bar to **mark read/unread**, **archive**, **delete**, or **analyze** multiple threads at once.`,
    },
    {
        id: 'sms-urgency',
        weight: 4,
        test: (n) =>
            /\b(sms|text message|twilio|urgency|out of office|ooo)\b/.test(n),
        reply: () =>
            `**Urgency settings** (sidebar): turn on out-of-office for auto-replies. While away, enable SMS to get texts for P1 mail — configure your phone and test Twilio in the expanded settings.`,
    },
    {
        id: 'ai-vs-rules',
        weight: 4,
        test: (n) =>
            /\b(without ai|no ai|rule based|rules only|when.*ai|use ai|tokens)\b/.test(n),
        reply: () =>
            `**Rules first:** Priority labels and many triage decisions use pattern rules — no tokens.\n**AI when:** Manual analyze on unclear threads, companion chat for complex tasks, and agent mode for multi-step Gmail/Calendar actions.\n\nThis chat answers common product questions instantly without AI.`,
    },
    {
        id: 'agent-mode',
        weight: 3,
        test: (n) => /\b(agent mode|multi step|tools)\b/.test(n),
        reply: () =>
            `${A.companionAgent}\n\nAgent mode calls Gmail/Calendar tools via Corsair. Simple FAQs are answered without AI; unfamiliar or action-heavy requests use the model.`,
    },
];

/**
 * Returns a canned reply for common product questions, or null to fall through to AI.
 */
export function matchChatFaq(
    message: string,
    personaId?: PersonaId,
): ChatFaqMatch | null {
    const raw = message.trim();
    if (!raw) return null;

    const normalized = normalize(raw);
    if (looksLikeActionTask(normalized)) return null;

    // Very long messages are usually bespoke tasks, not FAQ.
    if (normalized.length > 220 && !/\b(how|what is|where|help)\b/.test(normalized)) {
        return null;
    }

    let best: { rule: FaqRule; score: number } | null = null;

    for (const rule of FAQ_RULES) {
        if (!rule.test(normalized, raw)) continue;
        const score = rule.weight;
        if (!best || score > best.score) {
            best = { rule, score };
        }
    }

    if (!best || best.score < 3) return null;

    return {
        intent: best.rule.id,
        reply: best.rule.reply({ personaId }),
    };
}
