'use client';

import { useState } from 'react';
import type { EmailItem } from '@/lib/types';
import { copy } from '@/lib/copy';

const A = copy.app;

type Props = {
    email: EmailItem | null;
    open: boolean;
    onClose: () => void;
    onSave: (draft: string, send: boolean) => Promise<void>;
};

export function DraftPanel({ email, open, onClose, onSave }: Props) {
    const [draft, setDraft] = useState('');
    const [saving, setSaving] = useState(false);

    if (!open || !email) return null;

    const initialDraft = draft || email.analysis?.draftReply || '';

    return (
        <>
            <div className="fixed inset-0 modal-backdrop z-50" onClick={onClose} />
            <div className="fixed inset-x-4 md:inset-x-auto md:right-8 md:top-1/2 md:-translate-y-1/2 md:w-[500px] cursor-panel z-50 max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
                <div className="cursor-window-bar shrink-0">
                    <span className="cursor-window-dot cursor-window-dot-red" />
                    <span className="cursor-window-dot cursor-window-dot-amber" />
                    <span className="cursor-window-dot cursor-window-dot-green" />
                    <span className="cursor-window-title font-display">{A.panelCompose}</span>
                </div>
                <div className="p-5 overflow-y-auto flex-1">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <div className="cursor-label mb-1">{A.draftEyebrow}</div>
                            <h3 className="text-base font-display">{A.draftTitle}</h3>
                        </div>
                        <button onClick={onClose} className="cursor-btn-ghost text-xl p-1 w-8 h-8 rounded-full">×</button>
                    </div>
                    <p className="text-xs text-cursor-muted mb-3 font-display px-3 py-2 rounded-lg bg-surface-subtle border border-subtle">
                        To: {email.fromEmail} · Re: {email.subject}
                    </p>
                    <textarea
                        value={draft || email.analysis?.draftReply || ''}
                        onChange={(e) => setDraft(e.target.value)}
                        className="cursor-input w-full h-52 resize-none font-display text-xs leading-relaxed rounded-xl"
                        placeholder={A.draftPlaceholder}
                    />
                    <div className="flex gap-2 mt-4">
                        <button
                            disabled={saving}
                            onClick={async () => {
                                setSaving(true);
                                await onSave(draft || initialDraft, false);
                                setSaving(false);
                                onClose();
                            }}
                            className="cursor-btn-secondary flex-1 disabled:opacity-50"
                        >
                            {A.saveDraft}
                        </button>
                        <button
                            disabled={saving}
                            onClick={async () => {
                                setSaving(true);
                                await onSave(draft || initialDraft, true);
                                setSaving(false);
                                onClose();
                            }}
                            className="cursor-btn-primary flex-1 disabled:opacity-50"
                        >
                            {saving ? A.sending : A.send}
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
