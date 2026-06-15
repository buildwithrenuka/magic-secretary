import { NextRequest, NextResponse } from 'next/server';
import { processOAuthCallback } from 'corsair/oauth';
import { corsair, getOAuthRedirectUri } from '@/src/server/corsair';
import { trackUsageEvent } from '@/lib/analytics';
import { ensureCorsairReady, getConnectionStatus, nextPluginToConnect } from '@/lib/corsair-init';
import { ensureGmailWatch } from '@/lib/gmail-watch';
import { appUrl } from '@/lib/url';

function friendlyOAuthError(err: unknown): string {
    const message = err instanceof Error ? err.message : 'OAuth callback failed';
    if (message.includes('invalid_grant')) {
        return 'The authorization code has expired. Please connect with Google again.';
    }
    if (message.includes('malformed')) {
        return 'A redirect error occurred. Restart the application and try again.';
    }
    return message.slice(0, 200);
}

export async function GET(req: NextRequest) {
    const code = req.nextUrl.searchParams.get('code');
    const state = req.nextUrl.searchParams.get('state');
    const error = req.nextUrl.searchParams.get('error');

    if (error) {
        return NextResponse.redirect(
            appUrl(`/welcome?error=${encodeURIComponent(error === 'access_denied' ? 'Google access was declined' : error)}`),
        );
    }

    if (!code || !state) {
        return NextResponse.redirect(appUrl('/welcome?error=Missing+OAuth+code'));
    }

    try {
        await ensureCorsairReady();

        await processOAuthCallback(corsair, {
            code,
            state,
            redirectUri: getOAuthRedirectUri(),
        });

        const status = await getConnectionStatus();

        if (status.gmail === 'connected') {
            const watch = await ensureGmailWatch();
            if (!watch.ok && watch.error) {
                console.warn('[oauth callback] Gmail watch:', watch.error);
            }
        }

        const next = nextPluginToConnect(status);

        // Chain Gmail → Calendar automatically (separate Google consent screens).
        if (next) {
            return NextResponse.redirect(appUrl(`/api/connect/${next}`));
        }

        if (status.ready) {
            await trackUsageEvent({ event: 'gmail_connected', path: '/api/connect/callback' }).catch(
                () => undefined,
            );
            return NextResponse.redirect(appUrl('/app?connected=1'));
        }

        return NextResponse.redirect(appUrl('/welcome?error=Google+connection+was+not+completed'));
    } catch (err) {
        console.error('[oauth callback]', err);
        return NextResponse.redirect(
            appUrl(`/welcome?error=${encodeURIComponent(friendlyOAuthError(err))}`),
        );
    }
}
