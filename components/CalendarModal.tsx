'use client';

import { useState, useEffect } from 'react';
import type { EmailItem } from '@/lib/types';
import { copy } from '@/lib/copy';

const A = copy.app;

type Props = {
    email: EmailItem | null;
    open: boolean;
    onClose: () => void;
    onCreate: (data: {
        title: string;
        attendee: string;
        start: string;
        end: string;
        description: string;
    }) => Promise<void>;
};

function toLocalDatetime(iso: string): string {
    if (!iso) return '';
    try {
        const d = new Date(iso);
        const offset = d.getTimezoneOffset();
        const local = new Date(d.getTime() - offset * 60000);
        return local.toISOString().slice(0, 16);
    } catch {
        return '';
    }
}

export function CalendarModal({ email, open, onClose, onCreate }: Props) {
    const suggestion = email?.analysis?.calendarSuggestion;
    const [title, setTitle] = useState('');
    const [attendee, setAttendee] = useState('');
    const [start, setStart] = useState('');
    const [end, setEnd] = useState('');
    const [description, setDescription] = useState('');
    const [creating, setCreating] = useState(false);

    useEffect(() => {
        if (open && email) {
            setTitle(suggestion?.title ?? email.subject);
            setAttendee(suggestion?.attendee ?? email.fromEmail);
            setStart(toLocalDatetime(suggestion?.start ?? ''));
            setEnd(toLocalDatetime(suggestion?.end ?? ''));
            setDescription(suggestion?.description ?? `Meeting regarding: ${email.subject}`);
        }
    }, [open, email, suggestion]);

    if (!open || !email) return null;

    return (
        <>
            <div className="fixed inset-0 modal-backdrop z-50" onClick={onClose} />
            <div className="fixed inset-x-4 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:top-1/2 md:-translate-y-1/2 md:w-[540px] cursor-panel z-50 overflow-hidden shadow-2xl">
                <div className="cursor-window-bar">
                    <span className="cursor-window-dot cursor-window-dot-red" />
                    <span className="cursor-window-dot cursor-window-dot-amber" />
                    <span className="cursor-window-dot cursor-window-dot-green" />
                    <span className="cursor-window-title font-display">{A.panelInvite}</span>
                </div>
                <div className="p-5">
                    <div className="flex items-center justify-between mb-5">
                        <div>
                            <div className="cursor-label mb-1">{A.calendarModalEyebrow}</div>
                            <h3 className="text-base font-display">{A.calendarModalTitle}</h3>
                        </div>
                        <button onClick={onClose} className="cursor-btn-ghost text-xl p-1 w-8 h-8 rounded-full">×</button>
                    </div>

                    <div className="space-y-3">
                        <Field label={A.fieldTitle} value={title} onChange={setTitle} />
                        <Field label={A.fieldAttendee} value={attendee} onChange={setAttendee} />
                        <div className="grid grid-cols-2 gap-3">
                            <Field label={A.fieldStart} value={start} onChange={setStart} type="datetime-local" />
                            <Field label={A.fieldEnd} value={end} onChange={setEnd} type="datetime-local" />
                        </div>
                        <div>
                            <label className="cursor-label block mb-1.5">{A.fieldDescription}</label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="cursor-input w-full h-24 resize-none text-xs rounded-xl"
                            />
                        </div>
                    </div>

                    <button
                        disabled={creating || !title || !start || !end}
                        onClick={async () => {
                            setCreating(true);
                            await onCreate({
                                title,
                                attendee,
                                start: new Date(start).toISOString(),
                                end: new Date(end).toISOString(),
                                description,
                            });
                            setCreating(false);
                            onClose();
                        }}
                        className="cursor-btn-primary w-full mt-5 disabled:opacity-50"
                    >
                        {creating ? A.calendarModalCreating : A.calendarModalCreate}
                    </button>
                </div>
            </div>
        </>
    );
}

function Field({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
    return (
        <div>
            <label className="cursor-label block mb-1.5">{label}</label>
            <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="cursor-input text-xs rounded-xl" />
        </div>
    );
}
