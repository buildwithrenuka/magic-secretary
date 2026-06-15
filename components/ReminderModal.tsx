'use client';

import { useEffect, useState } from 'react';
import type { EmailItem } from '@/lib/types';
import { copy } from '@/lib/copy';

const R = copy.app.reminders;

type Props = {
    email: EmailItem | null;
    open: boolean;
    onClose: () => void;
    onSave: (remindAt: string, note: string) => Promise<void>;
};

function addHours(hours: number) {
    return new Date(Date.now() + hours * 60 * 60 * 1000);
}

function tomorrowMorning() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
    return d;
}

function inDays(days: number) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(9, 0, 0, 0);
    return d;
}

function toLocalInputValue(date: Date) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ReminderModal({ email, open, onClose, onSave }: Props) {
    const [customAt, setCustomAt] = useState('');
    const [note, setNote] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) return;
        setCustomAt(toLocalInputValue(addHours(1)));
        setNote(email?.analysis?.recommendedAction?.slice(0, 120) ?? '');
    }, [open, email]);

    if (!open || !email) return null;

    async function pick(date: Date) {
        setSaving(true);
        try {
            await onSave(date.toISOString(), note);
            onClose();
        } finally {
            setSaving(false);
        }
    }

    async function handleCustom() {
        if (!customAt) return;
        const d = new Date(customAt);
        if (Number.isNaN(d.getTime()) || d.getTime() <= Date.now()) return;
        await pick(d);
    }

    return (
        <div className="modal-backdrop fixed inset-0 z-[200] flex items-center justify-center p-4" onClick={onClose}>
            <div
                className="cursor-panel max-w-md w-full p-6"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="reminder-title"
            >
                <p className="cursor-label mb-1">{R.eyebrow}</p>
                <h2 id="reminder-title" className="text-lg font-display mb-1">{R.title}</h2>
                <p className="text-sm text-cursor-muted mb-5 line-clamp-2">{email.subject}</p>

                <div className="grid grid-cols-2 gap-2 mb-4">
                    {[
                        { label: R.preset1h, date: addHours(1) },
                        { label: R.presetTomorrow, date: tomorrowMorning() },
                        { label: R.preset3d, date: inDays(3) },
                        { label: R.preset1w, date: inDays(7) },
                    ].map((preset) => (
                        <button
                            key={preset.label}
                            type="button"
                            disabled={saving}
                            onClick={() => pick(preset.date)}
                            className="cursor-btn-secondary text-sm py-2.5 justify-center"
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>

                <label className="block text-xs text-cursor-muted mb-1.5">{R.customLabel}</label>
                <input
                    type="datetime-local"
                    value={customAt}
                    onChange={(e) => setCustomAt(e.target.value)}
                    className="cursor-input rounded-xl mb-3 w-full"
                />

                <label className="block text-xs text-cursor-muted mb-1.5">{R.noteLabel}</label>
                <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={R.notePlaceholder}
                    className="cursor-input rounded-xl w-full h-20 resize-none mb-4 font-body text-sm"
                />

                <div className="flex gap-2 justify-end">
                    <button type="button" onClick={onClose} className="cursor-btn-ghost">
                        {R.cancel}
                    </button>
                    <button
                        type="button"
                        onClick={handleCustom}
                        disabled={saving}
                        className="cursor-btn-primary"
                    >
                        {saving ? R.saving : R.save}
                    </button>
                </div>
            </div>
        </div>
    );
}
