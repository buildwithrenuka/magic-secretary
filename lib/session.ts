import { NextResponse, type NextRequest } from 'next/server';
import { runWithTenant } from '@/lib/tenant-context';

/**
 * Browser-session identity. Each browser gets an opaque random tenant id stored in an
 * httpOnly cookie; that id is the Corsair `tenantId`, so every session has its own isolated
 * mailbox/calendar/settings. The id is an unguessable bearer token (no extra signing needed).
 */
export const TENANT_COOKIE = 'ms_uid';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function mintTenantId(): string {
    return `u_${crypto.randomUUID().replace(/-/g, '')}`;
}

export function readTenantCookie(req: NextRequest): string | null {
    const value = req.cookies.get(TENANT_COOKIE)?.value?.trim();
    return value || null;
}

function tenantCookieSecure(): boolean {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() ?? '';
    if (appUrl.startsWith('https://')) return true;
    return process.env.NODE_ENV === 'production';
}

export function setTenantCookie(res: NextResponse, tenantId: string): void {
    res.cookies.set(TENANT_COOKIE, tenantId, {
        httpOnly: true,
        secure: tenantCookieSecure(),
        sameSite: 'lax',
        path: '/',
        maxAge: ONE_YEAR_SECONDS,
    });
}

/** Read the session tenant, minting a fresh one if the browser has none yet. */
export function getOrCreateTenant(req: NextRequest): { tenantId: string; isNew: boolean } {
    const existing = readTenantCookie(req);
    if (existing) return { tenantId: existing, isNew: false };
    return { tenantId: mintTenantId(), isNew: true };
}

/**
 * Run an API handler scoped to the browser's existing session tenant. Does not mint a new
 * tenant — minting here would overwrite the OAuth-connected session with an empty one.
 * Use getOrCreateTenant() only on /api/connect/* and /api/connect/status.
 */
export async function withTenantSession(
    req: NextRequest,
    handler: (tenantId: string) => Promise<NextResponse>,
): Promise<NextResponse> {
    const tenantId = readTenantCookie(req);
    if (!tenantId) {
        return NextResponse.json(
            {
                error: 'No active session. Sign in with Google from /welcome.',
                code: 'no_session',
            },
            { status: 401 },
        );
    }
    const res = await runWithTenant(tenantId, () => handler(tenantId));
    setTenantCookie(res, tenantId);
    return res;
}
