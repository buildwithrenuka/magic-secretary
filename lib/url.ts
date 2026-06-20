import type { NextRequest } from 'next/server';

type RequestLike = Pick<NextRequest, 'headers'> | { headers: Headers };

function headerFirst(headers: Headers, ...names: string[]): string | null {
    for (const name of names) {
        const value = headers.get(name);
        if (value) return value.split(',')[0]!.trim();
    }
    return null;
}

/** Public app base URL — prefers the incoming request host on deployed Workers. */
export function getAppBaseUrl(req?: RequestLike): string {
    if (req) {
        const host = headerFirst(req.headers, 'x-forwarded-host', 'host');
        if (host) {
            const proto =
                headerFirst(req.headers, 'x-forwarded-proto') ??
                (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
            return `${proto}://${host}`.replace(/\/$/, '');
        }
    }

    const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.trim();
    if (fromEnv) return fromEnv.replace(/\/$/, '');

    return 'http://localhost:3000';
}

/** Canonical public URL for OAuth redirect registration (must match Google Console). */
export function getCanonicalAppBaseUrl(): string {
    const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.trim();
    if (fromEnv) return fromEnv.replace(/\/$/, '');
    return getAppBaseUrl();
}

export function appUrl(path: string, req?: RequestLike): string {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    return `${getAppBaseUrl(req)}${normalized}`;
}
