'use client';

import { useState, useEffect, type CSSProperties } from 'react';
import Link from 'next/link';
import type { ConnectionStatus } from '@/lib/corsair-init';
import { copy } from '@/lib/copy';
import { CursorLogo, GoogleIcon } from '@/components/ui/CursorLogo';
import { AppShell } from '@/components/AppShell';

const O = copy.onboarding;

type Props = { error?: string | null };

export function Onboarding({ error: initialError }: Props) {
    const [status, setStatus] = useState<ConnectionStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [connecting, setConnecting] = useState(false);
    const [error, setError] = useState(initialError ?? '');

    useEffect(() => {
        fetch('/api/connect/status')
            .then((r) => r.json())
            .then((data) => {
                setStatus(data);
                if (data.ready) {
                    window.location.href = '/app';
                    return;
                }
                if (
                    data.gmail === 'connected' &&
                    data.googlecalendar !== 'connected' &&
                    !initialError
                ) {
                    window.location.href = '/api/connect/googlecalendar';
                }
            })
            .catch(() => setError(O.connectionError))
            .finally(() => setLoading(false));
    }, [initialError]);

    const step = status?.gmail !== 'connected' ? 1 : status?.googlecalendar !== 'connected' ? 2 : 3;
    const allConnected = status?.gmail === 'connected' && status?.googlecalendar === 'connected';

    return (
        <AppShell>
            <div className="min-h-screen flex items-center justify-center p-6">
                <div className="cursor-panel max-w-md w-full p-8 text-center ms-panel-enter ms-hover-lift">
                    <div className="flex justify-center mb-6 ms-enter-scale" style={{ '--ms-delay': '120ms' } as CSSProperties}>
                        <CursorLogo size="lg" />
                    </div>
                    <p className="cursor-label mb-2 ms-enter" style={{ '--ms-delay': '200ms' } as CSSProperties}>{O.eyebrow}</p>
                    <h1 className="text-2xl font-display tracking-tight mb-2 ms-enter" style={{ '--ms-delay': '280ms' } as CSSProperties}>{O.title}</h1>
                    <p className="text-cursor-muted text-sm mb-8 leading-relaxed ms-enter" style={{ '--ms-delay': '360ms' } as CSSProperties}>{O.body}</p>

                    {loading ? (
                        <div className="text-cursor-muted text-sm animate-pulse">
                            {status?.gmail === 'connected' && status?.googlecalendar !== 'connected'
                                ? O.continuingCalendar
                                : O.verifying}
                        </div>
                    ) : (
                        <>
                            <div className="flex justify-center gap-3 mb-8">
                                <Step n={1} label={O.stepLetters} done={status?.gmail === 'connected'} active={step >= 1} />
                                <div className="w-6 h-px bg-cursor-border self-center mt-[-12px]" />
                                <Step n={2} label={O.stepHours} done={status?.googlecalendar === 'connected'} active={step >= 2} />
                            </div>

                            {error && (
                                <div className="mb-4 p-3 rounded-cursor-lg border border-danger bg-danger-subtle text-sm text-danger">
                                    {decodeURIComponent(error.replace(/\+/g, ' '))}
                                </div>
                            )}

                            <button
                                onClick={() => {
                                    setConnecting(true);
                                    const plugin = status?.gmail === 'connected' ? 'googlecalendar' : 'gmail';
                                    window.location.href = `/api/connect/${plugin}`;
                                }}
                                disabled={connecting || allConnected}
                                className="cursor-btn-primary w-full py-3 disabled:opacity-50"
                            >
                                <GoogleIcon size={18} />
                                {connecting
                                    ? O.redirecting
                                    : step === 2
                                      ? O.continueCalendar
                                      : O.signIn}
                            </button>

                            <p className="text-xs text-cursor-muted mt-6 leading-relaxed">
                                {O.footnote}{' '}
                                <Link href="/terms" className="underline underline-offset-2 hover:text-cursor-text">
                                    Terms of Service
                                </Link>
                                {' · '}
                                <Link href="/privacy" className="underline underline-offset-2 hover:text-cursor-text">
                                    Privacy Policy
                                </Link>
                            </p>
                        </>
                    )}
                </div>
            </div>
        </AppShell>
    );
}

function Step({ n, label, active, done }: { n: number; label: string; active: boolean; done: boolean }) {
    return (
        <div className="flex flex-col items-center gap-1.5">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-display border
                ${done ? 'bg-cursor-accent text-cursor-accent-fg border-cursor-accent' :
                  active ? 'border-cursor-accent/30 bg-cursor-accent/10 text-cursor-text' :
                  'border-cursor-border text-cursor-muted bg-cursor-subtle'}`}>
                {done ? '✓' : n}
            </div>
            <span className="text-[10px] text-cursor-muted uppercase tracking-wider">{label}</span>
        </div>
    );
}
