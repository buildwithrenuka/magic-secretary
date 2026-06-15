import { NextRequest, NextResponse } from 'next/server';
import { subscribeInboxEvents } from '@/lib/inbox-events';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    const since = req.nextUrl.searchParams.get('since');
    const stream = subscribeInboxEvents(since);
    return new NextResponse(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache, no-transform',
            Connection: 'keep-alive',
        },
    });
}
