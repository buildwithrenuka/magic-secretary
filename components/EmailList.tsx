'use client';

import type { CSSProperties } from 'react';
import type { EmailItem } from '@/lib/types';
import { copy } from '@/lib/copy';
import { priorityLabel } from '@/lib/priority-labels';
import { formatRelativeDate, getInitials } from '@/lib/email-utils';
import { PanelChrome } from '@/components/ui/PanelChrome';

const A = copy.app;

type Props = {
    emails: EmailItem[];
    selectedId: string | null;
    selectedIds: Set<string>;
    onSelect: (id: string) => void;
    onToggleCheck: (id: string) => void;
    onSelectAll: () => void;
    analyzingId: string | null;
};

const PRIORITY_CLASS: Record<string, string> = {
    P1: 'priority-p1 cursor-badge',
    P2: 'priority-p2 cursor-badge',
    P3: 'priority-p3 cursor-badge',
};

export function EmailList({ emails, selectedId, selectedIds, onSelect, onToggleCheck, onSelectAll, analyzingId }: Props) {
    return (
        <PanelChrome title={A.panelInbox} className="ms-hover-lift">
            <div className="px-4 py-3 border-b border-subtle flex items-center justify-between bg-surface-header">
                <span className="text-sm font-medium font-display">{A.inboxTitle}</span>
                <button onClick={onSelectAll} className="cursor-btn-ghost text-xs py-1 px-2">
                    {selectedIds.size === emails.length ? A.deselectAll : A.selectAll}
                </button>
            </div>
            <div className="max-h-[calc(100vh-340px)] overflow-y-auto">
                {emails.length === 0 && (
                    <div className="p-12 text-center text-cursor-muted text-sm">{A.noEmails}</div>
                )}
                {emails.map((email, i) => (
                    <div
                        key={email.id}
                        onClick={() => onSelect(email.id)}
                        className={`email-row ms-list-item flex items-start gap-3 px-4 py-3.5 cursor-pointer border-b border-subtle
                            hover:bg-surface-hover
                            ${selectedId === email.id ? 'email-row-selected' : ''}`}
                        style={{ '--ms-index': Math.min(i, 12) } as CSSProperties}
                    >
                        <input
                            type="checkbox"
                            checked={selectedIds.has(email.id)}
                            onChange={(e) => { e.stopPropagation(); onToggleCheck(email.id); }}
                            onClick={(e) => e.stopPropagation()}
                            className="mt-2.5 shrink-0 accent-cursor-accent"
                        />
                        <div className="w-9 h-9 rounded-xl bg-avatar border border-avatar flex items-center justify-center text-xs font-medium shrink-0 text-cursor-muted">
                            {getInitials(email.from)}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                                {email.isUnread && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-cursor-accent shrink-0 unread-dot" />
                                )}
                                <span className={`text-sm truncate ${email.isUnread ? 'text-cursor-text font-medium' : 'text-cursor-muted'}`}>
                                    {email.from}
                                </span>
                                {email.analysis && (
                                    <span className={`shrink-0 ${PRIORITY_CLASS[email.analysis.priority]}`}>
                                        {priorityLabel(email.analysis.priority)}
                                    </span>
                                )}
                                <span className="text-xs text-cursor-muted ml-auto shrink-0 font-display opacity-70">
                                    {formatRelativeDate(email.date)}
                                </span>
                            </div>
                            <div className={`text-sm truncate mt-0.5 ${email.isUnread ? 'text-cursor-text/90' : 'text-cursor-muted'}`}>
                                {email.subject}
                            </div>
                            {email.scenarioTitle && (
                                <span className="scenario-chip mt-1.5 truncate max-w-full">
                                    {email.scenarioTitle}
                                </span>
                            )}
                            <div className="text-xs text-cursor-muted truncate mt-1 opacity-80">{email.snippet}</div>
                            {analyzingId === email.id && (
                                <div className="text-xs text-cursor-accent mt-1.5 animate-pulse font-display italic">{A.analyzing}</div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </PanelChrome>
    );
}
