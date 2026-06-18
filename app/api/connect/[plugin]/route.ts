import { NextRequest, NextResponse } from 'next/server';
import { generateOAuthUrl } from 'corsair/oauth';
import { corsair, getOAuthRedirectUri, DEFAULT_TENANT } from '@/src/server/corsair';
import { ensureCorsairReady, type ConnectPlugin } from '@/lib/corsair-init';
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

        const { url } = await generateOAuthUrl(corsair, plugin as ConnectPlugin, {
            tenantId: DEFAULT_TENANT,
            redirectUri: getOAuthRedirectUri(req),
        });

        return NextResponse.redirect(url);
    } catch (err) {
        const message = err instanceof Error ? err.message : 'OAuth start failed';
        return NextResponse.redirect(appUrl(`/welcome?error=${encodeURIComponent(message)}`, req));
    }
}
