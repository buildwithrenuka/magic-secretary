import { NextRequest, NextResponse } from 'next/server';
import { fetchCalendarEvents, createCalendarEvent } from '@/lib/calendar-service';
import { withTenantSession } from '@/lib/session';

export async function GET(req: NextRequest) {
    return withTenantSession(req, async () => {
        const { events, error, connected } = await fetchCalendarEvents();
        return NextResponse.json({ events, error, connected });
    });
}

export async function POST(req: NextRequest) {
    return withTenantSession(req, async () => {
        const body = await req.json();
        const { title, attendee, start, end, description } = body;

        if (!title || !start || !end) {
            return NextResponse.json({ error: 'title, start, and end required' }, { status: 400 });
        }

        try {
            const event = await createCalendarEvent({ title, attendee, start, end, description });
            return NextResponse.json({ success: true, event });
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to create event';
            return NextResponse.json({ error: message }, { status: 500 });
        }
    });
}
