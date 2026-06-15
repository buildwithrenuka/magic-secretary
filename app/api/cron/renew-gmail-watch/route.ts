import { NextRequest, NextResponse } from 'next/server';
import { runScheduledGmailWatchRenewal } from '@/lib/gmail-watch-cron';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthorized(req: NextRequest): boolean {
    const secret = process.env.CRON_SECRET?.trim();
    if (!secret) return process.env.NODE_ENV !== 'production';

    const auth = req.headers.get('authorization');
    if (auth === `Bearer ${secret}`) return true;

    const header = req.headers.get('x-cron-secret');
    return header === secret;
}

/** Manual or external cron trigger to renew Gmail push watch. */
export async function POST(req: NextRequest) {
    if (!isAuthorized(req)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const result = await runScheduledGmailWatchRenewal();
    if (!result.ok) {
        return NextResponse.json({ ok: false, error: result.error }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
}
