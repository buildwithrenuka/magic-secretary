'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

function getVisitorId(): string | null {
    if (typeof document === 'undefined') return null;
    const match = document.cookie.match(/(?:^|;\s*)ms_vid=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : null;
}

export function trackClientEvent(
    event: string,
    meta?: Record<string, unknown>,
    durationMs?: number,
) {
    const path = typeof window !== 'undefined' ? window.location.pathname : undefined;
    void fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            event,
            path,
            visitorId: getVisitorId(),
            meta,
            durationMs,
        }),
        keepalive: true,
    }).catch(() => undefined);
}

export function UsageTracker() {
    const pathname = usePathname();
    const startedAt = useRef<number>(Date.now());
    const lastPath = useRef<string | null>(null);

    useEffect(() => {
        if (!pathname || pathname.startsWith('/admin')) return;
        if (lastPath.current === pathname) return;
        lastPath.current = pathname;

        const durationMs =
            typeof performance !== 'undefined'
                ? Math.round(performance.now())
                : Date.now() - startedAt.current;

        const event = pathname === '/' ? 'landing_visit' : 'page_view';
        const meta: Record<string, unknown> = {};
        if (pathname === '/app') meta.surface = 'app';
        if (pathname === '/welcome') meta.surface = 'welcome';

        trackClientEvent(event, meta, durationMs);
        startedAt.current = Date.now();
    }, [pathname]);

    return null;
}
