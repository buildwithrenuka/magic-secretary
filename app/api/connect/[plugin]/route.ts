import { NextRequest, NextResponse } from 'next/server';
import { generateOAuthUrl } from 'corsair/oauth';
import { corsair, getOAuthRedirectUri } from '@/src/server/corsair';
import { ensureCorsairReady, ensureTenantAccounts, type ConnectPlugin } from '@/lib/corsair-init';
import { getOrCreateTenant, setTenantCookie } from '@/lib/session';
import { appUrl } from '@/lib/url';

const VALID_PLUGINS = new Set<string>(['gmail', 'googlecalendar']);

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ plugin: string }> },
) {
    const { plugin } = await params;

    if (!VALID_PLUGINS.has(plugin)) {
        return NextResponse.json({ error: 'Invalid plugin' }, { status: 400 });
    }

    try {
        await ensureCorsairReady();

        if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
            return NextResponse.json(
                {
                    error: 'Google OAuth not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env',
                },
                { status: 503 },
            );
        }

        // The session tenant identifies this browser; it is baked into the signed OAuth
        // state so the callback stores the tokens under this same tenant, and persisted as
        // a cookie so later requests read the right user's mailbox.
        const { tenantId } = getOrCreateTenant(req);

        // Account row + DEK must exist before OAuth can store tokens for this tenant.
        await ensureTenantAccounts(tenantId);

        const { url } = await generateOAuthUrl(corsair, plugin as ConnectPlugin, {
            tenantId,
            redirectUri: getOAuthRedirectUri(req),
        });

        const res = NextResponse.redirect(url);
        setTenantCookie(res, tenantId);
        return res;
    } catch (err) {
        const message = err instanceof Error ? err.message : 'OAuth start failed';
        return NextResponse.redirect(appUrl(`/welcome?error=${encodeURIComponent(message)}`, req));
    }
}
