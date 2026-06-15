'use client';

import type { CalendarEventItem } from '@/lib/types';
import { copy } from '@/lib/copy';
import { PanelChrome } from '@/components/ui/PanelChrome';

const A = copy.app;

type Props = {
    events: CalendarEventItem[];
    loading?: boolean;
    error?: string;
    connected?: boolean;
    onConnect?: () => void;
    onRefresh?: () => void;
};

export function CalendarView({ events, loading, error, connected, onConnect, onRefresh }: Props) {
    if (loading) {
        return (
            <div className="cursor-panel p-12 text-center text-cursor-muted text-sm font-display animate-pulse">
                {A.calendarLoading}
            </div>
        );
    }

    return (
        <PanelChrome title={A.panelCalendar}>
            <div className="px-4 py-3 border-b border-subtle flex items-start justify-between gap-3 bg-surface-header">
                <div>
                    <div className="cursor-label mb-1">{A.calendarEyebrow}</div>
                    <h2 className="text-sm font-display tracking-tight">{A.calendarTitle}</h2>
                    {error && <p className="text-xs text-warning mt-1">{error}</p>}
                </div>
                {onRefresh && (
                    <button type="button" onClick={onRefresh} className="cursor-btn-secondary text-xs shrink-0">
                        {A.calendarRefresh}
                    </button>
                )}
            </div>

            {connected === false && (
                <div className="px-4 py-6 border-b border-subtle bg-cursor-accent/5">
                    <p className="text-sm text-cursor-muted mb-4 leading-relaxed">{A.calendarConnectBody}</p>
                    <button type="button" onClick={onConnect} className="cursor-btn-primary text-sm">
                        {A.calendarConnect}
                    </button>
                </div>
            )}

            <div className="divide-y divide-subtle">
                {events.length === 0 && connected !== false && (
                    <div className="p-12 text-center text-cursor-muted text-sm">{A.calendarEmpty}</div>
                )}
                {events.map((event) => (
                    <div key={event.id} className="px-4 py-4 hover:bg-surface-hover transition-colors group">
                        <div className="flex items-start gap-3">
                            <div className="w-1 self-stretch rounded-full bg-gradient-to-b from-cursor-accent to-cursor-accent-secondary opacity-60 group-hover:opacity-100 transition-opacity" />
                            <div className="flex-1 min-w-0">
                                <div className="font-medium text-sm">{event.summary}</div>
                                <div className="text-xs text-cursor-muted mt-1 font-display">
                                    {formatEventTime(event.start, event.end)}
                                </div>
                                {event.attendees?.length ? (
                                    <div className="text-xs text-cursor-muted mt-1">{event.attendees.join(', ')}</div>
                                ) : null}
                                {event.htmlLink && (
                                    <a href={event.htmlLink} target="_blank" rel="noreferrer" className="text-xs text-cursor-accent hover:text-cursor-text mt-2 inline-block transition-colors">
                                        {A.calendarOpenExternal}
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </PanelChrome>
    );
}

function formatEventTime(start: string, end: string): string {
    try {
        const s = new Date(start);
        const e = new Date(end);
        const isAllDay = start.length === 10;
        if (isAllDay) {
            return s.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });
        }
        const opts: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
        return `${s.toLocaleString('en-IN', opts)} – ${e.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
    } catch {
        return `${start} – ${end}`;
    }
}
