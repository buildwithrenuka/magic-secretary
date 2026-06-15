import { NextRequest, NextResponse } from 'next/server';
import { trackUsageEvent } from '@/lib/analytics';
import { VISITOR_COOKIE } from '@/lib/admin-auth';
import { uniqueId } from '@/lib/id';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function visitorCookieOptions(maxAgeSeconds = 60 * 60 * 24 * 365) {
    return {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax' as const,
        path: '/',
        maxAge: maxAgeSeconds,
    };
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const event = typeof body.event === 'string' ? body.event.trim() : '';
        if (!event || event.length > 64) {
            return NextResponse.json({ error: 'Invalid event' }, { status: 400 });
        }

        let visitorId = req.cookies.get(VISITOR_COOKIE)?.value ?? body.visitorId;
        const response = NextResponse.json({ ok: true, visitorId: visitorId ?? null });

        if (!visitorId) {
            visitorId = uniqueId('v-');
            response.cookies.set(VISITOR_COOKIE, visitorId, visitorCookieOptions());
        }

        const path = typeof body.path === 'string' ? body.path.slice(0, 256) : null;
        const durationMs =
            typeof body.durationMs === 'number' && Number.isFinite(body.durationMs)
                ? Math.max(0, Math.min(Math.round(body.durationMs), 120_000))
                : null;
        const meta =
            body.meta && typeof body.meta === 'object' && !Array.isArray(body.meta)
                ? (body.meta as Record<string, unknown>)
                : {};

        await trackUsageEvent({
            event,
            visitorId,
            path,
            durationMs,
            meta,
        });

        return response;
    } catch (err) {
        console.error('[analytics/track]', err);
        // Don't break the site when analytics DB is slow.
        return NextResponse.json({ ok: false, skipped: true });
    }
}
