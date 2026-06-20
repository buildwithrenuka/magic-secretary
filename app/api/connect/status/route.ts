import { NextRequest, NextResponse } from 'next/server';
import { getConnectionStatus, type ConnectionStatus } from '@/lib/corsair-init';
import { getOrCreateTenant, setTenantCookie } from '@/lib/session';
import { runWithTenant } from '@/lib/tenant-context';

const NOT_CONNECTED: ConnectionStatus = {
    gmail: 'not_connected',
    googlecalendar: 'not_connected',
    ready: false,
};

export async function GET(req: NextRequest) {
    try {
        // Establish (or reuse) this browser's session tenant on first load, so the rest of
        // the app is scoped to it. A brand-new session has nothing connected yet.
        const { tenantId, isNew } = getOrCreateTenant(req);
        const status = isNew
            ? NOT_CONNECTED
            : await runWithTenant(tenantId, () => getConnectionStatus(tenantId));

        const res = NextResponse.json(status);
        setTenantCookie(res, tenantId);
        return res;
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Status check failed';
        return NextResponse.json({ ...NOT_CONNECTED, error: message }, { status: 500 });
    }
}
