'use client';

import { PERSONA_LIST } from '@/lib/personas';
import type { PersonaId } from '@/lib/types';
import { copy } from '@/lib/copy';

const A = copy.app;

export type PersonaFilter = PersonaId | 'all';

type Props = {
    persona: PersonaFilter;
    demoMode: boolean;
    onPersonaChange: (persona: PersonaFilter) => void;
    onDemoModeChange: (demo: boolean) => void;
};

export function PersonaSelector({ persona, demoMode, onPersonaChange, onDemoModeChange }: Props) {
    const activePersona = persona !== 'all' ? PERSONA_LIST.find((p) => p.id === persona) : null;

    return (
        <div className="space-y-3 font-display">
            <div>
                <div className="cursor-label mb-2">{A.personaLens}</div>
                <select
                    value={persona}
                    onChange={(e) => onPersonaChange(e.target.value as PersonaFilter)}
                    className="cursor-input w-full text-sm py-2.5 font-display"
                >
                    {PERSONA_LIST.map((p) => (
                        <option key={p.id} value={p.id}>
                            {A.personaLabels[p.id] ?? p.label}
                        </option>
                    ))}
                    <option value="all">{A.personaAll}</option>
                </select>
                        {activePersona && (
                    <p className="text-[11px] text-cursor-muted mt-2 leading-snug italic">
                        {A.personaTaglines[activePersona.id] ?? activePersona.tagline}
                    </p>
                )}
            </div>
            <label className="flex items-center gap-2.5 cursor-pointer group">
                <input
                    type="checkbox"
                    checked={demoMode}
                    onChange={(e) => onDemoModeChange(e.target.checked)}
                    className="accent-cursor-accent w-3.5 h-3.5"
                />
                <span className="text-xs text-cursor-muted group-hover:text-cursor-text transition-colors">
                    {A.personaDemo}
                </span>
            </label>
        </div>
    );
}

export const PERSONA_STORAGE_KEY = 'magic-secretary-persona';
export const DEMO_MODE_STORAGE_KEY = 'magic-secretary-demo-mode';

export function loadStoredPersona(): PersonaFilter {
    if (typeof window === 'undefined') return 'startup-founder';
    const stored = localStorage.getItem(PERSONA_STORAGE_KEY);
    if (stored === 'all') return 'all';
    if (stored && PERSONA_LIST.some((p) => p.id === stored)) return stored as PersonaId;
    return 'startup-founder';
}

export function loadStoredDemoMode(): boolean {
    if (typeof window === 'undefined') return true;
    const stored = localStorage.getItem(DEMO_MODE_STORAGE_KEY);
    if (stored === null) return true;
    return stored === '1';
}
