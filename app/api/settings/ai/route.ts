import { NextRequest, NextResponse } from 'next/server';
import {
    clearUserOpenAiKey,
    getUserAiSettings,
    saveUserOpenAiKey,
} from '@/lib/user-ai-settings';
import { withTenantSession } from '@/lib/session';

export async function GET(req: NextRequest) {
    return withTenantSession(req, async () => {
        try {
            const settings = await getUserAiSettings();
            return NextResponse.json({
                ...settings,
                policy:
                    'Pattern rules run first (P1 in subject, newsletters, etc.). AI runs only when urgency is unclear and you have added a key.',
            });
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to load AI settings';
            return NextResponse.json({ error: message }, { status: 500 });
        }
    });
}

export async function PATCH(req: NextRequest) {
    return withTenantSession(req, async () => {
        try {
            const body = await req.json();
            if (body.clearKey) {
                const settings = await clearUserOpenAiKey();
                return NextResponse.json({ settings });
            }
            if (!body.openaiApiKey || typeof body.openaiApiKey !== 'string') {
                return NextResponse.json({ error: 'openaiApiKey required' }, { status: 400 });
            }
            const settings = await saveUserOpenAiKey(body.openaiApiKey);
            return NextResponse.json({ settings });
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to save API key';
            return NextResponse.json({ error: message }, { status: 500 });
        }
    });
}
