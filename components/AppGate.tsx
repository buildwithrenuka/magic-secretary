'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Dashboard } from '@/components/Dashboard';
import { Onboarding } from '@/components/Onboarding';
import { AppShell } from '@/components/AppShell';
import { copy } from '@/lib/copy';
import type { ConnectionStatus } from '@/lib/corsair-init';

function AppGateInner() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [status, setStatus] = useState<ConnectionStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const error = searchParams.get('error');
    const justConnected = searchParams.get('connected') === '1';
    const initialPersona = searchParams.get('persona');

    useEffect(() => {
        let cancelled = false;

        async function loadStatus() {
            setLoading(true);
            setLoadError(null);
            try {
                const res = await fetch('/api/connect/status', { cache: 'no-store', credentials: 'same-origin' });
                const data = await res.json();
                if (cancelled) return;
                if (!res.ok) {
                    setLoadError(data.error ?? copy.app.connectionCheckFailed);
                    setStatus(data);
                    return;
                }
                setStatus(data);
            } catch {
                if (!cancelled) setLoadError(copy.app.connectionCheckFailed);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        loadStatus();
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        if (!justConnected) return;
        router.replace('/app', { scroll: false });
    }, [justConnected, router]);

    if (loading) {
        return (
            <AppShell>
                <div className="min-h-screen flex items-center justify-center">
                    <span className="text-cursor-muted text-sm font-display animate-pulse">{copy.app.loading}</span>
                </div>
            </AppShell>
        );
    }

    if (loadError && !status?.ready) {
        return (
            <AppShell>
                <div className="min-h-screen flex items-center justify-center p-6">
                    <div className="cursor-panel max-w-md w-full p-8 text-center">
                        <p className="text-danger text-sm mb-4">{loadError}</p>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="cursor-btn-secondary"
                        >
                            {copy.app.retry}
                        </button>
                    </div>
                </div>
            </AppShell>
        );
    }

    if (!status?.ready) {
        return <Onboarding error={error} />;
    }

    return <Dashboard justConnected={justConnected} initialPersona={initialPersona} />;
}

export function AppGate() {
    return (
        <Suspense fallback={
            <AppShell>
                <div className="min-h-screen flex items-center justify-center">
                    <span className="text-cursor-muted text-sm font-display animate-pulse">{copy.app.loading}</span>
                </div>
            </AppShell>
        }>
            <AppGateInner />
        </Suspense>
    );
}
