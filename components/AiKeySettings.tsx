'use client';

import { useCallback, useEffect, useState } from 'react';
import { copy } from '@/lib/copy';

const C = copy.app.aiKey;

type AiSettings = {
    hasKey: boolean;
    keyHint: string | null;
    allowEnvFallback: boolean;
    policy?: string;
};

type Props = {
    onToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
};

export function AiKeySettings({ onToast }: Props) {
    const [settings, setSettings] = useState<AiSettings | null>(null);
    const [expanded, setExpanded] = useState(false);
    const [draft, setDraft] = useState('');
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try {
            const res = await fetch('/api/settings/ai');
            const data = await res.json();
            if (data.hasKey !== undefined) setSettings(data);
        } catch {
            onToast?.(C.loadFailed, 'error');
        }
    }, [onToast]);

    useEffect(() => {
        load();
    }, [load]);

    async function saveKey() {
        if (!draft.trim()) return;
        setSaving(true);
        try {
            const res = await fetch('/api/settings/ai', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ openaiApiKey: draft.trim() }),
            });
            const data = await res.json();
            if (data.settings) {
                setSettings({ ...settings!, ...data.settings, policy: settings?.policy });
                setDraft('');
                onToast?.(C.saved, 'success');
            } else {
                onToast?.(data.error ?? C.saveFailed, 'error');
            }
        } catch {
            onToast?.(C.saveFailed, 'error');
        } finally {
            setSaving(false);
        }
    }

    async function removeKey() {
        setSaving(true);
        try {
            const res = await fetch('/api/settings/ai', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ clearKey: true }),
            });
            const data = await res.json();
            if (data.settings) {
                setSettings({ ...settings!, ...data.settings });
                onToast?.(C.removed, 'info');
            }
        } catch {
            onToast?.(C.saveFailed, 'error');
        } finally {
            setSaving(false);
        }
    }

    if (!settings) return null;

    return (
        <div className="space-y-2 font-display border-t border-subtle pt-4 mt-2">
            <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="w-full flex items-center justify-between text-left group"
            >
                <span className="cursor-label">{C.eyebrow}</span>
                <span className="text-cursor-muted text-xs group-hover:text-cursor-text transition-colors">
                    {expanded ? '−' : '+'}
                </span>
            </button>

            {!expanded && (
                <p className="text-[10px] text-cursor-muted italic leading-snug">
                    {settings.hasKey ? C.statusHasKey(settings.keyHint ?? '') : C.statusNoKey}
                </p>
            )}

            {expanded && (
                <div className="space-y-3">
                    <p className="text-[10px] text-cursor-muted italic leading-snug">{C.policy}</p>
                    {settings.hasKey ? (
                        <div className="space-y-2">
                            <p className="text-xs text-cursor-text/80">{C.connected(settings.keyHint ?? '')}</p>
                            <button
                                type="button"
                                onClick={removeKey}
                                disabled={saving}
                                className="cursor-btn-ghost text-xs py-1 px-0"
                            >
                                {C.remove}
                            </button>
                        </div>
                    ) : (
                        <>
                            <label className="block">
                                <span className="text-[11px] text-cursor-muted">{C.inputLabel}</span>
                                <input
                                    type="password"
                                    value={draft}
                                    onChange={(e) => setDraft(e.target.value)}
                                    placeholder="sk-…"
                                    autoComplete="off"
                                    disabled={saving}
                                    className="cursor-input w-full text-xs mt-1 py-2"
                                />
                            </label>
                            <button
                                type="button"
                                onClick={saveKey}
                                disabled={saving || !draft.trim()}
                                className="cursor-btn-secondary w-full text-xs py-2"
                            >
                                {saving ? C.saving : C.save}
                            </button>
                        </>
                    )}
                    {settings.allowEnvFallback && !settings.hasKey && (
                        <p className="text-[10px] text-warning italic">{C.envFallbackHint}</p>
                    )}
                </div>
            )}
        </div>
    );
}
