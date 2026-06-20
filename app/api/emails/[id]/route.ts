import { NextRequest, NextResponse } from 'next/server';
import { analyzeEmailById, fetchEmailById } from '@/lib/gmail-service';
import { isPersonaId } from '@/lib/personas';
import { withTenantSession } from '@/lib/session';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    return withTenantSession(req, async () => {
        const { id } = await params;
        const email = await fetchEmailById(id);
        if (!email) return NextResponse.json({ error: 'Email not found' }, { status: 404 });
        return NextResponse.json({ email });
    });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    return withTenantSession(req, async () => {
        const { id } = await params;
        const body = await req.json().catch(() => ({}));
        const personaParam = (body as { persona?: string }).persona;
        const personaId = isPersonaId(personaParam) ? personaParam : undefined;
        const result = await analyzeEmailById(id, personaId);
        if (!result) return NextResponse.json({ error: 'Email not found' }, { status: 404 });
        return NextResponse.json({
            email: result.email,
            urgency: result.urgency,
            usedAi: result.usedAi,
            triageSource: result.triageSource,
        });
    });
}
