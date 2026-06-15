'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { AdminStats } from '@/lib/analytics';
import { AppShell } from '@/components/AppShell';
import { ThemeToggle } from '@/components/ThemeToggle';

function formatNumber(n: number) {
    return new Intl.NumberFormat('en-IN').format(n);
}

function formatTime(iso: string) {
    return new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function StatCard({
    label,
    value,
    hint,
    accent,
}: {
    label: string;
    value: string | number;
    hint?: string;
    accent?: 'green' | 'amber' | 'blue';
}) {
    const accentClass =
        accent === 'green'
            ? 'border-emerald-500/30'
            : accent === 'amber'
              ? 'border-warning/30'
              : accent === 'blue'
                ? 'border-cursor-accent/30'
                : 'border-subtle';

    return (
        <div className={`cursor-panel p-4 border ${accentClass}`}>
            <p className="text-[10px] uppercase tracking-wider text-cursor-muted">{label}</p>
            <p className="text-2xl font-display mt-1 text-cursor-text">{value}</p>
            {hint ? <p className="text-[11px] text-cursor-muted mt-1 leading-snug">{hint}</p> : null}
        </div>
    );
}

function DailyChart({ daily }: { daily: AdminStats['daily'] }) {
    const maxViews = Math.max(1, ...daily.map((d) => d.pageViews));

    if (!daily.length) {
        return <p className="text-sm text-cursor-muted">No traffic data yet.</p>;
    }

    return (
        <div className="space-y-2">
            <div className="flex items-end gap-1.5 h-36">
                {daily.map((point) => (
                    <div key={point.day} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                        <div
                            className="w-full rounded-t bg-cursor-accent/70 transition-all"
                            style={{ height: `${Math.max(8, (point.pageViews / maxViews) * 100)}%` }}
                            title={`${point.day}: ${point.pageViews} views`}
                        />
                        <span className="text-[9px] text-cursor-muted truncate w-full text-center">
                            {point.day.slice(5)}
                        </span>
                    </div>
                ))}
            </div>
            <p className="text-[10px] text-cursor-muted">Page views — last 14 days</p>
        </div>
    );
}

export function AdminDashboard() {
    const [authenticated, setAuthenticated] = useState<boolean | null>(null);
    const [configured, setConfigured] = useState(true);
    const [password, setPassword] = useState('');
    const [loginError, setLoginError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [statsError, setStatsError] = useState<string | null>(null);

    const checkSession = useCallback(async () => {
        const res = await fetch('/api/admin/login');
        const data = await res.json();
        setAuthenticated(Boolean(data.authenticated));
        setConfigured(data.configured !== false);
    }, []);

    const loadStats = useCallback(async () => {
        setLoading(true);
        setStatsError(null);
        try {
            const res = await fetch('/api/admin/stats');
            const data = await res.json();
            if (!res.ok && data.error) {
                setStatsError(data.error);
                if (res.status === 401) setAuthenticated(false);
                return;
            }
            setStats(data as AdminStats);
            if (data.dbError) {
                setStatsError(`Database slow or unreachable: ${data.dbError}`);
            }
        } catch {
            setStatsError('Network error while loading stats');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void checkSession();
    }, [checkSession]);

    useEffect(() => {
        if (authenticated) void loadStats();
    }, [authenticated, loadStats]);

    async function handleLogin(e: React.FormEvent) {
        e.preventDefault();
        setLoginError(null);
        try {
            const res = await fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password }),
            });
            const data = await res.json();
            if (!res.ok) {
                setLoginError(data.error ?? 'Login failed');
                return;
            }
            setAuthenticated(true);
            setPassword('');
            void loadStats();
        } catch {
            setLoginError('Login failed');
        }
    }

    async function handleLogout() {
        await fetch('/api/admin/logout', { method: 'POST' });
        setAuthenticated(false);
        setStats(null);
    }

    const healthLabel = useMemo(() => {
        if (!stats) return '—';
        const { avgPageLoadMs, eventsLastHour } = stats.performance;
        if (avgPageLoadMs != null && avgPageLoadMs > 3000) return 'Slow';
        if (eventsLastHour > 0) return 'Active';
        return 'Quiet';
    }, [stats]);

    if (authenticated === null) {
        return (
            <AppShell>
                <div className="min-h-screen flex items-center justify-center">
                    <span className="text-cursor-muted text-sm animate-pulse">Loading admin…</span>
                </div>
            </AppShell>
        );
    }

    if (!authenticated) {
        return (
            <AppShell>
                <div className="min-h-screen flex items-center justify-center p-6">
                    <div className="cursor-panel max-w-sm w-full p-8">
                        <p className="cursor-label text-[10px]">Admin</p>
                        <h1 className="text-xl font-display mt-1">Magic Secretary</h1>
                        <p className="text-xs text-cursor-muted mt-2 leading-relaxed">
                            Website performance aur user usage monitor karne ke liye login karein.
                        </p>
                        {!configured ? (
                            <p className="text-[11px] text-warning mt-4 leading-snug">
                                Set <code className="text-cursor-text">ADMIN_SECRET</code> in env to enable admin login in production.
                            </p>
                        ) : null}
                        <form onSubmit={handleLogin} className="mt-6 space-y-3">
                            <label className="block">
                                <span className="text-[11px] text-cursor-muted">Admin password</span>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="cursor-input w-full text-sm mt-1 py-2"
                                    autoComplete="current-password"
                                    required
                                />
                            </label>
                            {loginError ? <p className="text-xs text-danger">{loginError}</p> : null}
                            <button type="submit" className="cursor-btn-primary w-full text-sm py-2.5">
                                Sign in
                            </button>
                        </form>
                        <Link href="/" className="block text-center text-[11px] text-cursor-muted mt-4 hover:text-cursor-text">
                            ← Back to site
                        </Link>
                    </div>
                </div>
            </AppShell>
        );
    }

    return (
        <AppShell>
            <div className="min-h-screen p-4 md:p-8 max-w-6xl mx-auto">
                <header className="flex flex-wrap items-start justify-between gap-4 mb-8">
                    <div>
                        <p className="cursor-label text-[10px]">Admin dashboard</p>
                        <h1 className="text-2xl font-display">Usage & performance</h1>
                        <p className="text-xs text-cursor-muted mt-1">
                            Kitne users ne site use ki, conversions, aur product activity.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <ThemeToggle />
                        <button
                            type="button"
                            onClick={() => void loadStats()}
                            disabled={loading}
                            className="cursor-btn-secondary text-xs px-3 py-2"
                        >
                            {loading ? 'Refreshing…' : 'Refresh'}
                        </button>
                        <button type="button" onClick={() => void handleLogout()} className="cursor-btn-secondary text-xs px-3 py-2">
                            Logout
                        </button>
                    </div>
                </header>

                {statsError ? (
                    <div className="cursor-panel p-4 border border-danger/30 text-danger text-sm mb-6">{statsError}</div>
                ) : null}

                {stats ? (
                    <>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                            <StatCard
                                label="Total visitors"
                                value={formatNumber(stats.visitors.total)}
                                hint="Unique browsers (all time)"
                                accent="blue"
                            />
                            <StatCard
                                label="Visitors today"
                                value={formatNumber(stats.visitors.today)}
                                hint={`${formatNumber(stats.visitors.last7Days)} in last 7 days`}
                                accent="green"
                            />
                            <StatCard
                                label="Page views today"
                                value={formatNumber(stats.engagement.pageViewsToday)}
                                hint={`${formatNumber(stats.engagement.pageViewsLast7Days)} this week`}
                            />
                            <StatCard
                                label="Site health"
                                value={healthLabel}
                                hint={
                                    stats.performance.avgPageLoadMs != null
                                        ? `Avg load ${stats.performance.avgPageLoadMs}ms (7d)`
                                        : 'No load samples yet'
                                }
                                accent={healthLabel === 'Slow' ? 'amber' : 'green'}
                            />
                        </div>

                        <div className="grid md:grid-cols-2 gap-4 mb-6">
                            <div className="cursor-panel p-5">
                                <h2 className="text-sm font-display mb-4">Users & conversions</h2>
                                <dl className="space-y-3 text-sm">
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-cursor-muted">Demo opens</dt>
                                        <dd className="font-medium">{formatNumber(stats.engagement.demoOpens)}</dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-cursor-muted">Gmail connected</dt>
                                        <dd className="font-medium">{formatNumber(stats.engagement.gmailConnections)}</dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-cursor-muted">Calendar connected</dt>
                                        <dd className="font-medium">{formatNumber(stats.engagement.calendarConnections)}</dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-cursor-muted">Paying users</dt>
                                        <dd className="font-medium">{formatNumber(stats.engagement.payingUsers)}</dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-cursor-muted">Active subscriptions</dt>
                                        <dd className="font-medium">{formatNumber(stats.engagement.activeSubscriptions)}</dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-cursor-muted">Visitors (30 days)</dt>
                                        <dd className="font-medium">{formatNumber(stats.visitors.last30Days)}</dd>
                                    </div>
                                </dl>
                            </div>

                            <div className="cursor-panel p-5">
                                <h2 className="text-sm font-display mb-4">Product activity</h2>
                                <dl className="space-y-3 text-sm">
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-cursor-muted">Emails analyzed</dt>
                                        <dd className="font-medium">{formatNumber(stats.product.emailsAnalyzed)}</dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-cursor-muted">Away mode enabled</dt>
                                        <dd className="font-medium">{formatNumber(stats.product.awayModeActivations)}</dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-cursor-muted">OOO replies sent</dt>
                                        <dd className="font-medium">{formatNumber(stats.product.oooRepliesSent)}</dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-cursor-muted">SMS alerts sent</dt>
                                        <dd className="font-medium">{formatNumber(stats.product.smsAlertsSent)}</dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-cursor-muted">Gmail push processed</dt>
                                        <dd className="font-medium">{formatNumber(stats.product.gmailPushProcessed)}</dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-cursor-muted">Events last hour</dt>
                                        <dd className="font-medium">{formatNumber(stats.performance.eventsLastHour)}</dd>
                                    </div>
                                </dl>
                            </div>
                        </div>

                        <div className="grid lg:grid-cols-5 gap-4 mb-6">
                            <div className="cursor-panel p-5 lg:col-span-2">
                                <h2 className="text-sm font-display mb-4">Performance</h2>
                                <dl className="space-y-3 text-sm">
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-cursor-muted">Avg page load (7d)</dt>
                                        <dd className="font-medium">
                                            {stats.performance.avgPageLoadMs != null
                                                ? `${stats.performance.avgPageLoadMs} ms`
                                                : '—'}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-cursor-muted">P95 page load (7d)</dt>
                                        <dd className="font-medium">
                                            {stats.performance.p95PageLoadMs != null
                                                ? `${stats.performance.p95PageLoadMs} ms`
                                                : '—'}
                                        </dd>
                                    </div>
                                </dl>
                            </div>
                            <div className="cursor-panel p-5 lg:col-span-3">
                                <h2 className="text-sm font-display mb-4">Traffic trend</h2>
                                <DailyChart daily={stats.daily} />
                            </div>
                        </div>

                        <div className="cursor-panel p-5">
                            <div className="flex items-center justify-between gap-4 mb-4">
                                <h2 className="text-sm font-display">Recent activity</h2>
                                <span className="text-[10px] text-cursor-muted">
                                    Updated {formatTime(stats.generatedAt)}
                                </span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="text-left text-cursor-muted border-b border-subtle">
                                            <th className="py-2 pr-3 font-normal">Time</th>
                                            <th className="py-2 pr-3 font-normal">Event</th>
                                            <th className="py-2 pr-3 font-normal">Path</th>
                                            <th className="py-2 font-normal">Visitor</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {stats.recentEvents.map((row) => (
                                            <tr key={row.id} className="border-b border-subtle/60">
                                                <td className="py-2 pr-3 whitespace-nowrap text-cursor-muted">
                                                    {formatTime(row.createdAt)}
                                                </td>
                                                <td className="py-2 pr-3 font-medium">{row.event}</td>
                                                <td className="py-2 pr-3 text-cursor-muted">{row.path ?? '—'}</td>
                                                <td className="py-2 text-cursor-muted font-mono truncate max-w-[120px]">
                                                    {row.visitorId ? row.visitorId.slice(0, 12) : '—'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="cursor-panel p-8 text-center text-cursor-muted text-sm">
                        {loading ? 'Loading metrics…' : 'No stats loaded'}
                    </div>
                )}
            </div>
        </AppShell>
    );
}
