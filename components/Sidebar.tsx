'use client';

import Link from 'next/link';
import type { NavSection } from '@/lib/types';
import { copy } from '@/lib/copy';
import { CursorLogo } from '@/components/ui/CursorLogo';
import { PersonaSelector, type PersonaFilter } from '@/components/PersonaSelector';
import { UrgencySettings } from '@/components/UrgencySettings';
import { AiKeySettings } from '@/components/AiKeySettings';
import { ThemeToggle } from '@/components/ThemeToggle';

const NAV_ITEMS: { id: NavSection; label: string; icon: string }[] = [
    { id: 'inbox', label: copy.nav.letters, icon: '◈' },
    { id: 'calendar', label: copy.nav.hours, icon: '◷' },
    { id: 'chat', label: copy.nav.companion, icon: '◎' },
];

type Props = {
    active: NavSection;
    onNavigate: (section: NavSection) => void;
    mobileOpen?: boolean;
    onCloseMobile?: () => void;
    persona: PersonaFilter;
    demoMode: boolean;
    onPersonaChange: (persona: PersonaFilter) => void;
    onDemoModeChange: (demo: boolean) => void;
    onToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
    onUrgency?: (urgency?: import('@/lib/types').UrgencyActionResult) => void;
};

export function Sidebar({
    active,
    onNavigate,
    mobileOpen,
    onCloseMobile,
    persona,
    demoMode,
    onPersonaChange,
    onDemoModeChange,
    onToast,
    onUrgency,
}: Props) {
    return (
        <>
            {mobileOpen && (
                <div className="fixed inset-0 bg-overlay backdrop-blur-sm z-40 md:hidden" onClick={onCloseMobile} />
            )}
            <aside
                className={`app-sidebar flex flex-col z-50
                    fixed md:relative inset-y-0 left-0 w-[260px]
                    transform transition-transform duration-300 ease-out p-4
                    ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
                    md:block shrink-0`}
            >
                <div className="mb-8 px-1 pt-1 overflow-visible">
                    <CursorLogo size="sm" />
                </div>
                <nav className="flex flex-col gap-1 flex-1">
                    {NAV_ITEMS.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => { onNavigate(item.id); onCloseMobile?.(); }}
                            className={`cursor-nav-item flex items-center gap-2.5 ${active === item.id ? 'cursor-nav-item-active' : ''}`}
                        >
                            <span className="text-xs opacity-60" aria-hidden>{item.icon}</span>
                            {item.label}
                        </button>
                    ))}
                </nav>
                <div className="mb-4 px-0 persona-card">
                    <PersonaSelector
                        persona={persona}
                        demoMode={demoMode}
                        onPersonaChange={onPersonaChange}
                        onDemoModeChange={onDemoModeChange}
                    />
                    <UrgencySettings demoMode={demoMode} onToast={onToast} onUrgency={onUrgency} />
                    <AiKeySettings onToast={onToast} />
                </div>
                <div className="mt-auto pt-4 border-t border-subtle space-y-2 px-1">
                    <ThemeToggle className="w-full justify-center" compact />
                    <Link href="/" className="cursor-btn-ghost text-xs p-0 hover:bg-transparent">
                        {copy.nav.backHome}
                    </Link>
                    <div className="text-[11px] text-cursor-muted">
                        <a href="https://corsair.dev" target="_blank" rel="noreferrer" className="hover:text-cursor-accent transition-colors">Corsair ↗</a>
                    </div>
                </div>
            </aside>
        </>
    );
}
