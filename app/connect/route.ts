import { NextRequest, NextResponse } from 'next/server';
import { resolveConnectLink } from 'corsair';
import { corsair } from '@/src/server/corsair';
import { ensureCorsairReady, ensureTenantAccounts } from '@/lib/corsair-init';
import { setTenantCookie } from '@/lib/session';
import { appUrl } from '@/lib/url';

/**
 * Corsair auth-missing errors link here (`connect.baseUrl`). Uses the official
 * resolveConnectLink API so redirectUri matches createCorsair({ connect }).
 */
export async function GET(req: NextRequest) {
    const state = req.nextUrl.searchParams.get('state');
    if (!state) {
        return NextResponse.redirect(appUrl('/welcome', req));
    }

    try {
        await ensureCorsairReady();

        const { oauthUrl, tenantId } = await resolveConnectLink(corsair, state);
        await ensureTenantAccounts(tenantId);

        const res = NextResponse.redirect(oauthUrl);
        setTenantCookie(res, tenantId);
        return res;
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Connect failed';
        return NextResponse.redirect(appUrl(`/welcome?error=${encodeURIComponent(message)}`, req));
    }
}
