import { NextResponse } from 'next/server';
import { getAdminStats, emptyAdminStats } from '@/lib/analytics';
import { isAdminAuthenticated } from '@/lib/admin-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    if (!(await isAdminAuthenticated())) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const stats = await getAdminStats();
        return NextResponse.json(stats);
    } catch (err) {
        console.error('[admin/stats]', err);
        const message = err instanceof Error ? err.message : 'Failed to load admin stats';
        return NextResponse.json(emptyAdminStats(message));
    }
}
