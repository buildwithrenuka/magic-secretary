'use client';

import type { Reminder } from '@/lib/types';
import { copy } from '@/lib/copy';

const R = copy.app.reminders;

type Props = {
    reminders: Reminder[];
    due: Reminder[];
    onOpenEmail: (emailId: string | null) => void;
    onDismiss: (id: string) => void;
    onDone: (id: string) => void;
};

function formatWhen(iso: string) {
    try {
        return new Date(iso).toLocaleString('en-IN', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    } catch {
        return iso;
    }
}

export function RemindersBar({ reminders, due, onOpenEmail, onDismiss, onDone }: Props) {
    const upcoming = reminders.filter((r) => !due.some((d) => d.id === r.id));
    const show = due.length > 0 || upcoming.length > 0;
    if (!show) return null;

    return (
        <div className="mb-4 space-y-2">
            {due.length > 0 && (
                <div className="cursor-inset p-4 border border-warning bg-warning-subtle">
                    <p className="cursor-label mb-2 text-warning">{R.dueEyebrow}</p>
                    <ul className="space-y-2">
                        {due.map((r) => (
                            <ReminderRow
                                key={r.id}
                                reminder={r}
                                urgent
                                onOpen={() => onOpenEmail(r.emailId)}
                                onDismiss={() => onDismiss(r.id)}
                                onDone={() => onDone(r.id)}
                            />
                        ))}
                    </ul>
                </div>
            )}
            {upcoming.length > 0 && (
                <div className="cursor-inset p-4">
                    <p className="cursor-label mb-2">{R.upcomingEyebrow}</p>
                    <ul className="space-y-2">
                        {upcoming.slice(0, 5).map((r) => (
                            <ReminderRow
                                key={r.id}
                                reminder={r}
                                onOpen={() => onOpenEmail(r.emailId)}
                                onDismiss={() => onDismiss(r.id)}
                                onDone={() => onDone(r.id)}
                            />
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

function ReminderRow({
    reminder,
    urgent,
    onOpen,
    onDismiss,
    onDone,
}: {
    reminder: Reminder;
    urgent?: boolean;
    onOpen: () => void;
    onDismiss: () => void;
    onDone: () => void;
}) {
    return (
        <li className="flex flex-wrap items-start gap-2 gap-y-1 text-sm">
            <button
                type="button"
                onClick={onOpen}
                className={`text-left flex-1 min-w-0 hover:text-cursor-accent transition-colors ${urgent ? 'font-medium text-cursor-text' : 'text-cursor-muted'}`}
            >
                <span className="line-clamp-1">{reminder.subject}</span>
                <span className="block text-xs opacity-80 mt-0.5">{formatWhen(reminder.remindAt)}</span>
            </button>
            <div className="flex gap-1 shrink-0">
                <button type="button" onClick={onDone} className="cursor-btn-ghost text-xs py-1 px-2">
                    {R.done}
                </button>
                <button type="button" onClick={onDismiss} className="cursor-btn-ghost text-xs py-1 px-2">
                    {R.dismiss}
                </button>
            </div>
        </li>
    );
}
