'use client';

import type { EmailItem } from '@/lib/types';
import { copy } from '@/lib/copy';
import { priorityLabel } from '@/lib/priority-labels';
import { ThinkingDots } from './ThinkingDots';
import { PanelChrome } from '@/components/ui/PanelChrome';

const A = copy.app;

type Props = {
    email: EmailItem | null;
    analyzing: boolean;
    onAnalyze: () => void;
    onOpenDraft: () => void;
    onOpenCalendar: () => void;
    onOpenReminder: () => void;
};

export function EmailDetail({ email, analyzing, onAnalyze, onOpenDraft, onOpenCalendar, onOpenReminder }: Props) {
    if (!email) {
        return (
            <div className="cursor-panel ms-panel-enter p-12 flex flex-col items-center justify-center h-full min-h-[320px] text-center ms-hover-lift">
                <div className="w-12 h-12 rounded-2xl bg-cursor-accent/10 border border-cursor-accent/20 flex items-center justify-center mb-4 text-lg opacity-70">
                    ✉
                </div>
                <p className="text-cursor-muted text-sm max-w-[220px] leading-relaxed">{A.selectEmail}</p>
            </div>
        );
    }

    return (
        <div key={email.id} className="ms-enter-right">
        <PanelChrome title={A.panelDetail} className="ms-hover-lift">
            <div className="p-5">
                <div className="flex items-start justify-between gap-4 mb-4 pb-4 border-b border-subtle">
                    <div className="min-w-0">
                        {email.scenarioTitle && (
                            <span className="scenario-chip mb-2 inline-flex">
                                {A.scenarioLabel}: {email.scenarioTitle}
                            </span>
                        )}
                        <h2 className="text-lg font-display leading-snug tracking-tight">{email.subject}</h2>
                        <p className="text-sm text-cursor-muted mt-1.5 font-display text-xs">
                            {email.from} · {email.fromEmail}
                        </p>
                    </div>
                    {email.analysis && (
                        <span className={`cursor-badge shrink-0 ${
                            email.analysis.priority === 'P1' ? 'priority-p1' :
                            email.analysis.priority === 'P2' ? 'priority-p2' : 'priority-p3'
                        }`}>
                            {priorityLabel(email.analysis.priority)}
                        </span>
                    )}
                </div>

                <div className="text-sm text-cursor-muted whitespace-pre-wrap mb-6 max-h-48 overflow-y-auto leading-relaxed rounded-xl bg-surface-subtle border border-subtle p-4">
                    {email.body || email.snippet}
                </div>

                {analyzing && <ThinkingDots />}

                {email.analysis && !analyzing && (
                    <div className="space-y-3">
                        <div className="cursor-inset p-4 border-l-2 border-l-cursor-accent">
                            <div className="cursor-label mb-2">{A.intelligenceBrief}</div>
                            <p className="text-sm text-cursor-text/90 leading-relaxed">{email.analysis.summaryHinglish}</p>
                        </div>
                        <div className="cursor-inset p-4">
                            <div className="cursor-label mb-2">{A.recommendedAction}</div>
                            <p className="text-sm text-cursor-text/90 leading-relaxed">{email.analysis.recommendedAction}</p>
                        </div>
                        {email.analysis.calendarSuggestion && (
                            <div className="cursor-inset p-4 border border-cursor-accent/25 bg-cursor-accent/5">
                                <div className="cursor-label mb-2 text-cursor-accent">{A.meetingDetected}</div>
                                <p className="text-sm font-medium">{email.analysis.calendarSuggestion.title}</p>
                                <p className="text-xs text-cursor-muted mt-1 font-display">
                                    {formatSuggestionTime(email.analysis.calendarSuggestion.start, email.analysis.calendarSuggestion.end)}
                                </p>
                                {email.analysis.calendarSuggestion.attendee && (
                                    <p className="text-xs text-cursor-muted mt-1">{email.analysis.calendarSuggestion.attendee}</p>
                                )}
                            </div>
                        )}
                    </div>
                )}

                <div className="flex flex-wrap gap-2 mt-6">
                    {!email.analysis && (
                        <button onClick={onAnalyze} disabled={analyzing} className="cursor-btn-primary disabled:opacity-50">
                            {analyzing ? A.analyzing : A.analyze}
                        </button>
                    )}
                    {email.analysis && (
                        <>
                            <button onClick={onOpenDraft} className="cursor-btn-primary">{A.editDraft}</button>
                            <button onClick={onOpenCalendar} className="cursor-btn-secondary">{A.createInvite}</button>
                        </>
                    )}
                    <button onClick={onOpenReminder} className="cursor-btn-secondary">{A.setReminder}</button>
                </div>
            </div>
        </PanelChrome>
        </div>
    );
}

function formatSuggestionTime(start: string, end: string): string {
    try {
        const s = new Date(start);
        const e = new Date(end);
        return `${s.toLocaleString('en-IN', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} – ${e.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
    } catch {
        return `${start} – ${end}`;
    }
}
