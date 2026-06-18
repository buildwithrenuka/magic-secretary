'use client';

import { useEffect, useId, useRef, useState } from 'react';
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

const PERSONA_OPTIONS: { value: PersonaFilter; label: string }[] = [
    ...PERSONA_LIST.map((p) => ({
        value: p.id as PersonaFilter,
        label: A.personaLabels[p.id] ?? p.label,
    })),
    { value: 'all', label: A.personaAll },
];

export function PersonaSelector({ persona, demoMode, onPersonaChange, onDemoModeChange }: Props) {
    const activePersona = persona !== 'all' ? PERSONA_LIST.find((p) => p.id === persona) : null;
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const listId = useId();
    const selectedLabel = PERSONA_OPTIONS.find((o) => o.value === persona)?.label ?? A.personaAll;

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (event: MouseEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    return (
        <div className="space-y-3 font-display">
            <div ref={rootRef} className="relative">
                <div className="cursor-label mb-2">{A.personaLens}</div>
                <button
                    type="button"
                    id={`${listId}-trigger`}
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    aria-controls={`${listId}-list`}
                    onClick={() => setOpen((prev) => !prev)}
                    className="persona-select-trigger cursor-input w-full text-sm py-2.5 font-display text-left"
                >
                    <span className="truncate">{selectedLabel}</span>
                    <span className="persona-select-chevron" aria-hidden />
                </button>
                {open && (
                    <ul
                        id={`${listId}-list`}
                        role="listbox"
                        aria-labelledby={`${listId}-trigger`}
                        className="persona-select-menu"
                    >
                        {PERSONA_OPTIONS.map((option) => {
                            const selected = option.value === persona;
                            return (
                                <li key={option.value} role="presentation">
                                    <button
                                        type="button"
                                        role="option"
                                        aria-selected={selected}
                                        className={`persona-select-option${selected ? ' persona-select-option-active' : ''}`}
                                        onClick={() => {
                                            onPersonaChange(option.value);
                                            setOpen(false);
                                        }}
                                    >
                                        {option.label}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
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
