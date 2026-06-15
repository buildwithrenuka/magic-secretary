'use client';

import { useCallback, useEffect, useState } from 'react';
import { copy } from '@/lib/copy';
import type { UrgencyActionResult } from '@/lib/types';

const U = copy.app.urgency;

type AwayModeStatus = 'off' | 'ooo_only' | 'needs_phone' | 'active';

type UrgencySettingsData = {
    oooEnabled: boolean;
    oooMessage: string;
    oooUntil: string | null;
    smsEnabled: boolean;
    smsPhone: string;
    smsOnP1: boolean;
};

type Props = {
    demoMode?: boolean;
    onToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
    onUrgency?: (urgency?: UrgencyActionResult) => void;
};

function statusCopy(status: AwayModeStatus): string {
    switch (status) {
        case 'active':
        case 'needs_phone':
            return status === 'needs_phone' ? U.awayStatusNeedsPhone : U.awayStatusActive;
        case 'ooo_only':
            return U.awayStatusOooOnly;
        default:
            return U.awayStatusOff;
    }
}

function statusClass(status: AwayModeStatus): string {
    if (status === 'active') return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100';
    if (status === 'needs_phone' || status === 'ooo_only') return 'border-warning/40 bg-warning/10 text-warning';
    return 'border-subtle bg-cursor-surface/50 text-cursor-muted';
}

export function UrgencySettings({ demoMode, onToast, onUrgency }: Props) {
    const [settings, setSettings] = useState<UrgencySettingsData | null>(null);
    const [awayMode, setAwayMode] = useState(false);
    const [awayModeStatus, setAwayModeStatus] = useState<AwayModeStatus>('off');
    const [smsConfigured, setSmsConfigured] = useState(false);
    const [saving, setSaving] = useState(false);
    const [testingSms, setTestingSms] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [customizeOoo, setCustomizeOoo] = useState(false);

    const load = useCallback(async () => {
        try {
            const res = await fetch('/api/settings/urgency');
            const data = await res.json();
            if (data.settings) {
                setSettings(data.settings);
                setSmsConfigured(Boolean(data.smsConfigured));
                setAwayMode(Boolean(data.awayMode));
                setAwayModeStatus((data.awayModeStatus as AwayModeStatus) ?? 'off');
            }
        } catch {
            onToast?.(U.loadFailed, 'error');
        }
    }, [onToast]);

    useEffect(() => {
        load();
    }, [load]);

    async function testSms() {
        setTestingSms(true);
        try {
            const res = await fetch('/api/settings/urgency/test-sms', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone: settings?.smsPhone }),
            });
            const data = await res.json();
            if (data.success) onToast?.(U.testSmsOk, 'success');
            else onToast?.(data.error ?? U.testSmsFailed, 'error');
        } catch {
            onToast?.(U.testSmsFailed, 'error');
        } finally {
            setTestingSms(false);
        }
    }

    async function save(
        patch: Partial<UrgencySettingsData> & { awayMode?: boolean },
        opts?: { silent?: boolean },
    ) {
        if (!settings) return;
        const next = { ...settings, ...patch };
        if (patch.awayMode !== undefined) {
            setAwayMode(patch.awayMode);
        }
        setSettings(next);
        setSaving(true);
        try {
            const res = await fetch('/api/settings/urgency', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...next, awayMode: patch.awayMode, demo: demoMode === true }),
            });
            const data = await res.json();
            if (data.settings) {
                setSettings(data.settings);
                setSmsConfigured(Boolean(data.smsConfigured));
                setAwayMode(Boolean(data.awayMode));
                setAwayModeStatus((data.awayModeStatus as AwayModeStatus) ?? 'off');
                if (!opts?.silent) onToast?.(U.saved, 'success');
                if (data.urgency) onUrgency?.(data.urgency);
            } else {
                onToast?.(data.error ?? U.saveFailed, 'error');
            }
        } catch {
            onToast?.(U.saveFailed, 'error');
        } finally {
            setSaving(false);
        }
    }

    if (!settings) return null;

    return (
        <div className="space-y-3 font-display border-t border-subtle pt-4 mt-2">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <p className="cursor-label text-[10px]">{U.eyebrow}</p>
                    <p className="text-sm text-cursor-text mt-0.5">{U.awayToggle}</p>
                    <p className="text-[10px] text-cursor-muted mt-1 leading-snug">{U.awayHint}</p>
                </div>
                <button
                    type="button"
                    role="switch"
                    aria-checked={awayMode}
                    disabled={saving}
                    onClick={() => save({ awayMode: !awayMode })}
                    className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${
                        awayMode ? 'bg-cursor-accent' : 'bg-cursor-muted/30'
                    }`}
                >
                    <span
                        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                            awayMode ? 'translate-x-5' : ''
                        }`}
                    />
                </button>
            </div>

            <div className={`rounded-md border px-3 py-2 text-[11px] leading-snug ${statusClass(awayModeStatus)}`}>
                {statusCopy(awayModeStatus)}
            </div>

            {awayMode && (
                <label className="block">
                    <span className="text-[11px] text-cursor-muted">{U.awayUntilLabel}</span>
                    <input
                        type="datetime-local"
                        value={settings.oooUntil ? settings.oooUntil.slice(0, 16) : ''}
                        onChange={(e) =>
                            save(
                                {
                                    oooUntil: e.target.value
                                        ? new Date(e.target.value).toISOString()
                                        : null,
                                },
                                { silent: true },
                            )
                        }
                        disabled={saving}
                        className="cursor-input w-full text-xs mt-1 py-2"
                    />
                </label>
            )}

            <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="w-full flex items-center justify-between text-left group"
            >
                <span className="cursor-label text-[10px]">{U.advancedEyebrow}</span>
                <span className="text-cursor-muted text-xs group-hover:text-cursor-text transition-colors">
                    {expanded ? '−' : '+'}
                </span>
            </button>

            {expanded && (
                <div className="space-y-4 pl-1">
                    <section className="space-y-2">
                        <button
                            type="button"
                            onClick={() => setCustomizeOoo((v) => !v)}
                            className="text-[11px] text-cursor-muted hover:text-cursor-text transition-colors"
                        >
                            {customizeOoo ? '−' : '+'} {U.oooMessageLabel}
                        </button>
                        {customizeOoo && (
                            <textarea
                                value={settings.oooMessage}
                                onChange={(e) => setSettings({ ...settings, oooMessage: e.target.value })}
                                onBlur={() => save({ oooMessage: settings.oooMessage }, { silent: true })}
                                rows={4}
                                disabled={saving}
                                className="cursor-input w-full text-xs py-2 resize-none"
                            />
                        )}
                    </section>

                    <section className="space-y-2 border-t border-subtle pt-3">
                        <label className="block">
                            <span className="text-[11px] text-cursor-muted">{U.smsPhoneLabel}</span>
                            <input
                                type="tel"
                                value={settings.smsPhone}
                                onChange={(e) => setSettings({ ...settings, smsPhone: e.target.value })}
                                onBlur={() => save({ smsPhone: settings.smsPhone }, { silent: true })}
                                placeholder="+91XXXXXXXXXX"
                                disabled={saving || !awayMode}
                                className="cursor-input w-full text-xs mt-1 py-2"
                            />
                        </label>
                        {!smsConfigured && awayMode && (
                            <p className="text-[10px] text-cursor-muted italic leading-snug">{U.smsDemoHint}</p>
                        )}
                        {smsConfigured && awayMode && settings.smsPhone.trim() && (
                            <p className="text-[10px] text-emerald-200/80 italic leading-snug">{U.smsReady}</p>
                        )}
                        {awayMode && settings.smsPhone.trim() && (
                            <button
                                type="button"
                                onClick={testSms}
                                disabled={testingSms || saving}
                                className="cursor-btn-secondary w-full text-xs py-2"
                            >
                                {testingSms ? U.testSmsSending : U.testSms}
                            </button>
                        )}
                    </section>
                </div>
            )}
        </div>
    );
}
