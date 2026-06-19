import { NextRequest, NextResponse } from 'next/server';
import { fetchEmails, getEmailStats } from '@/lib/gmail-service';
import { isPersonaId } from '@/lib/personas';
import { withTenantSession } from '@/lib/session';

export async function GET(req: NextRequest) {
    return withTenantSession(req, async () => {
        try {
            const q = req.nextUrl.searchParams.get('q') ?? undefined;
            const maxResults = Number(req.nextUrl.searchParams.get('maxResults') ?? 30);
            const personaParam = req.nextUrl.searchParams.get('persona');
            const personaId = isPersonaId(personaParam) ? personaParam : personaParam === 'all' ? 'all' : undefined;
            const demo = req.nextUrl.searchParams.get('demo') === '1';

            const { emails, error, demoMode, urgency } = await fetchEmails({
                q,
                maxResults,
                personaId,
                demo,
            });
            const stats = await getEmailStats(emails);

            return NextResponse.json({ emails, stats, error, demoMode, urgency });
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to load emails';
            console.error('[api/emails]', err);
            return NextResponse.json(
                { emails: [], stats: { total: 0, unread: 0, p1: 0, p2: 0, p3: 0 }, error: message },
                { status: 500 },
            );
        }
    });
}
