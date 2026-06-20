import { NextRequest, NextResponse } from 'next/server';
import { bulkModifyEmails, analyzeEmailById } from '@/lib/gmail-service';
import type { BulkAction } from '@/lib/types';
import { isPersonaId } from '@/lib/personas';
import { withTenantSession } from '@/lib/session';

export async function POST(req: NextRequest) {
    return withTenantSession(req, async () => {
    const body = await req.json();
    const { ids, action, persona: personaParam } = body as {
        ids: string[];
        action: BulkAction;
        persona?: string;
    };
    const personaId = isPersonaId(personaParam) ? personaParam : undefined;

    if (!ids?.length || !action) {
        return NextResponse.json({ error: 'ids and action required' }, { status: 400 });
    }

    if (action === 'analyze') {
        const results = await Promise.all(ids.map((id) => analyzeEmailById(id, personaId)));
        const analyzed = results.filter(Boolean) as NonNullable<Awaited<ReturnType<typeof analyzeEmailById>>>[];
        return NextResponse.json({
            success: true,
            emails: analyzed.map((r) => r.email),
            urgency: analyzed.map((r) => r.urgency).filter(Boolean),
        });
    }

    await bulkModifyEmails(ids, action);
    return NextResponse.json({ success: true });
    });
}
