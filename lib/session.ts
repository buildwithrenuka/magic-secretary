import type { NextRequest, NextResponse } from 'next/server';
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

export function setTenantCookie(res: NextResponse, tenantId: string): void {
    res.cookies.set(TENANT_COOKIE, tenantId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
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
 * Run an API handler scoped to the browser's session tenant: resolves (or mints) the tenant,
 * runs the handler inside the tenant AsyncLocalStorage context, and persists the session cookie
 * on the response.
 */
export async function withTenantSession(
    req: NextRequest,
    handler: (tenantId: string) => Promise<NextResponse>,
): Promise<NextResponse> {
    const { tenantId } = getOrCreateTenant(req);
    const res = await runWithTenant(tenantId, () => handler(tenantId));
    setTenantCookie(res, tenantId);
    return res;
}
