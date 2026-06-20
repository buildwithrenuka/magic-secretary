import { NextRequest, NextResponse } from 'next/server';
import { decodeOAuthState, processOAuthCallback } from 'corsair/oauth';
import { corsair, getOAuthRedirectUri } from '@/src/server/corsair';
import { trackUsageEvent } from '@/lib/analytics';
import {
    ensureCorsairReady,
    ensureTenantAccounts,
    getConnectionStatus,
    nextPluginToConnect,
    waitForPluginTokens,
    type ConnectPlugin,
} from '@/lib/corsair-init';
import { ensureGmailWatch } from '@/lib/gmail-watch';
import { runWithTenant } from '@/lib/tenant-context';
import { setTenantCookie } from '@/lib/session';
import { appUrl } from '@/lib/url';

function friendlyOAuthError(err: unknown): string {
    const message = err instanceof Error ? err.message : 'OAuth callback failed';
    if (message.includes('invalid_grant')) {
        return 'The authorization code has expired. Please connect with Google again.';
    }
    if (message.includes('timeout') && message.includes('connect')) {
        return 'Database connection timed out. Please try again in a moment.';
    }
    if (message.includes('malformed')) {
        return 'A redirect error occurred. Restart the application and try again.';
    }
    if (message.includes('Account not found')) {
        return 'Google account setup failed. Please try connecting again.';
    }
    if (message.includes('Google tokens were not saved')) {
        return 'Google tokens were not saved. Please try connecting again.';
    }
    return message.slice(0, 200);
}

export async function GET(req: NextRequest) {
    const code = req.nextUrl.searchParams.get('code');
    const state = req.nextUrl.searchParams.get('state');
    const error = req.nextUrl.searchParams.get('error');

    if (error) {
        return NextResponse.redirect(
            appUrl(`/welcome?error=${encodeURIComponent(error === 'access_denied' ? 'Google access was declined' : error)}`, req),
        );
    }

    if (!code || !state) {
        return NextResponse.redirect(appUrl('/welcome?error=Missing+OAuth+code', req));
    }

    try {
        await ensureCorsairReady();

        // Account rows + DEKs must exist before token storage (Hyperdrive can lag on reads).
        const oauthState = decodeOAuthState(state);
        if (oauthState?.tenantId) {
            await ensureTenantAccounts(oauthState.tenantId);
        }

        // The tenant is decoded from the signed OAuth state — it matches the session that
        // started the connect, so tokens land under this browser's tenant.
        const { tenantId, plugin } = await processOAuthCallback(corsair, {
            code,
            state,
            redirectUri: getOAuthRedirectUri(req),
        });

        // Verify tokens before any further setup — re-running setupCorsair here can
        // race Hyperdrive read-after-write and cause false "tokens not saved" errors.
        const tokensSaved = await waitForPluginTokens(tenantId, plugin as ConnectPlugin);
        if (!tokensSaved) {
            console.error('[oauth callback] tokens missing after OAuth', { tenantId, plugin });
            throw new Error('Google tokens were not saved. Please try connecting again.');
        }

        const status = await getConnectionStatus(tenantId);

        const redirectWithSession = (path: string) => {
            const res = NextResponse.redirect(appUrl(path, req));
            setTenantCookie(res, tenantId);
            return res;
        };

        if (status.gmail === 'connected') {
            void runWithTenant(tenantId, () => ensureGmailWatch()).then((watch) => {
                if (!watch.ok && watch.error) {
                    console.warn('[oauth callback] Gmail watch:', watch.error);
                }
            });
        }

        const next = nextPluginToConnect(status);

        // Chain Gmail → Calendar automatically (separate Google consent screens).
        if (next) {
            return redirectWithSession(`/api/connect/${next}`);
        }

        if (status.ready) {
            await trackUsageEvent({ event: 'gmail_connected', path: '/api/connect/callback' }).catch(
                () => undefined,
            );
            return redirectWithSession('/app?connected=1');
        }

        return redirectWithSession('/welcome?error=Google+connection+was+not+completed');
    } catch (err) {
        console.error('[oauth callback]', err);
        return NextResponse.redirect(
            appUrl(`/welcome?error=${encodeURIComponent(friendlyOAuthError(err))}`, req),
        );
    }
}
