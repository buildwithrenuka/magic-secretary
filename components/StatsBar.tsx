'use client';

import type { CSSProperties } from 'react';
import type { EmailStats } from '@/lib/types';
import { copy } from '@/lib/copy';

const A = copy.app;

type Props = {
    stats: EmailStats;
    connectionError?: string;
    demoMode?: boolean;
};

export function StatsBar({ stats, connectionError, demoMode }: Props) {
    return (
        <div className="mb-5 pb-6 border-b border-subtle ms-enter" style={{ '--ms-delay': '0ms' } as CSSProperties}>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
                <div>
                    <p className="cursor-label mb-2">{A.statsEyebrow}</p>
                    <h1 className="text-2xl md:text-3xl font-display tracking-tight">
                        <span className="text-gradient">{A.statsTitle}</span>
                    </h1>
                    <p className="text-cursor-muted mt-1.5 text-sm max-w-lg">
                        {connectionError && !demoMode
                            ? A.statsDisconnected
                            : A.statsSummary(stats.total, stats.unread, stats.p1)}
                    </p>
                    {demoMode && (
                        <span className="scenario-chip mt-2 inline-flex">{A.demoBadge}</span>
                    )}
                </div>
            </div>
            {connectionError && !demoMode && (
                <p className="text-xs text-cursor-muted mb-4 truncate font-display px-3 py-2 rounded-lg bg-danger-subtle border border-danger" title={connectionError}>
                    {connectionError.slice(0, 120)}
                </p>
            )}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard label={A.statUrgent} value={stats.p1} urgent index={0} />
                <StatCard label={A.statAwaiting} value={stats.unread} index={1} />
                <StatCard label={A.statInView} value={stats.total} index={2} />
                <StatCard label={A.statDeferred} value={stats.p2 + stats.p3} accent="text-warning" index={3} />
            </div>
        </div>
    );
}

function StatCard({
    label,
    value,
    accent,
    urgent,
    index,
}: {
    label: string;
    value: number;
    accent?: string;
    urgent?: boolean;
    index: number;
}) {
    return (
        <div
            className={`cursor-inset p-4 stat-card-glow ms-panel-enter ms-hover-lift ${urgent ? 'stat-card-burning' : ''}`}
            style={{ '--ms-delay': `${120 + index * 70}ms` } as CSSProperties}
        >
            <div className={`text-2xl md:text-3xl font-display tabular-nums tracking-tight ${urgent ? 'text-burning' : accent ?? 'text-cursor-text'}`}>
                {value}
            </div>
            <div className="cursor-label mt-1.5">{label}</div>
        </div>
    );
}
