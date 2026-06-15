'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Onboarding } from '@/components/Onboarding';
import { AppShell } from '@/components/AppShell';
import { copy } from '@/lib/copy';

function WelcomeInner() {
    const searchParams = useSearchParams();
    const error = searchParams.get('error');
    return <Onboarding error={error} />;
}

export default function WelcomePage() {
    return (
        <Suspense fallback={
            <AppShell>
                <div className="min-h-screen flex items-center justify-center">
                    <span className="text-cursor-muted text-sm font-display animate-pulse">{copy.app.loading}</span>
                </div>
            </AppShell>
        }>
            <WelcomeInner />
        </Suspense>
    );
}
