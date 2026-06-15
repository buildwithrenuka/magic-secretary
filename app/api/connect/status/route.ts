import { NextResponse } from 'next/server';
import { getConnectionStatus } from '@/lib/corsair-init';

export async function GET() {
    try {
        const status = await getConnectionStatus();
        return NextResponse.json(status);
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Status check failed';
        return NextResponse.json(
            {
                gmail: 'not_connected',
                googlecalendar: 'not_connected',
                ready: false,
                error: message,
            },
            { status: 500 },
        );
    }
}
