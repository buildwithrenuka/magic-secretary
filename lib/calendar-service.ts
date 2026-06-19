import { tenantCorsair } from '@/src/server/corsair';
import { ensureCorsairReady, getConnectionStatus } from '@/lib/corsair-init';
import type { CalendarEventItem } from './types';

const CALENDAR_TIMEOUT_MS = 25000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    return Promise.race([
        promise,
        new Promise<T>((_, reject) =>
            setTimeout(() => reject(new Error('Calendar API timeout — check Google Calendar connection')), ms),
        ),
    ]);
}

export async function fetchCalendarEvents(): Promise<{
    events: CalendarEventItem[];
    error?: string;
    connected: boolean;
}> {
    try {
        await ensureCorsairReady();
        const status = await getConnectionStatus();

        if (status.googlecalendar !== 'connected') {
            return {
                events: [],
                connected: false,
                error: 'Google Calendar is not connected. Authorise calendar access in Settings to load your events.',
            };
        }

        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const in30Days = new Date(startOfToday.getTime() + 30 * 24 * 60 * 60 * 1000);

        const result = await withTimeout(
            tenantCorsair().googlecalendar.api.events.getMany({
                calendarId: 'primary',
                timeMin: startOfToday.toISOString(),
                timeMax: in30Days.toISOString(),
                singleEvents: true,
                orderBy: 'startTime',
                maxResults: 50,
            }),
            CALENDAR_TIMEOUT_MS,
        );

        const events: CalendarEventItem[] = (result.items ?? []).map((event) => ({
            id: event.id ?? '',
            summary: event.summary ?? '(No title)',
            start: event.start?.dateTime ?? event.start?.date ?? '',
            end: event.end?.dateTime ?? event.end?.date ?? '',
            attendees: event.attendees?.map((a) => a.email ?? '').filter(Boolean),
            location: event.location,
            htmlLink: event.htmlLink,
        }));

        return { events, connected: true };
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch calendar';
        const authMissing = /auth-missing|authentication required/i.test(message);

        if (authMissing) {
            return {
                events: [],
                connected: false,
                error: 'Google Calendar authorisation has expired. Reconnect in Settings.',
            };
        }

        const status = await getConnectionStatus().catch(() => null);
        if (status?.googlecalendar === 'connected') {
            return { events: [], connected: true, error: message };
        }
        return { events: getDemoEvents(), connected: false, error: message };
    }
}

export async function createCalendarEvent(params: {
    title: string;
    attendee: string;
    start: string;
    end: string;
    description?: string;
}) {
    await ensureCorsairReady();
    const status = await getConnectionStatus();
    if (status.googlecalendar !== 'connected') {
        throw new Error('Google Calendar is not connected. Connect it in Settings first.');
    }

    return tenantCorsair().googlecalendar.api.events.create({
        calendarId: 'primary',
        sendUpdates: 'all',
        event: {
            summary: params.title,
            description: params.description,
            start: { dateTime: params.start, timeZone: 'Asia/Kolkata' },
            end: { dateTime: params.end, timeZone: 'Asia/Kolkata' },
            attendees: params.attendee ? [{ email: params.attendee }] : undefined,
            reminders: {
                useDefault: false,
                overrides: [
                    { method: 'popup', minutes: 30 },
                    { method: 'popup', minutes: 10 },
                    { method: 'email', minutes: 60 },
                ],
            },
        },
    });
}

function getDemoEvents(): CalendarEventItem[] {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    const end = new Date(tomorrow.getTime() + 3600000);

    return [
        {
            id: 'demo-event-1',
            summary: 'Board Review',
            start: tomorrow.toISOString(),
            end: end.toISOString(),
            attendees: ['eleanor.whitmore@meridian.co'],
        },
    ];
}
