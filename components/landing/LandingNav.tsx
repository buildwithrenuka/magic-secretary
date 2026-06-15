'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { copy } from '@/lib/copy';
import { CursorLogo } from '@/components/ui/CursorLogo';
import { ThemeToggle } from '@/components/ThemeToggle';

const LINKS = [
    { href: '#intro', label: copy.nav.home },
    { href: '#why-us', label: copy.nav.whyUs },
    { href: '#compare', label: copy.nav.compare },
    { href: '#features', label: copy.nav.features },
    { href: '/for/founders', label: copy.nav.founders, route: true },
    { href: '#how-it-works', label: copy.nav.howItWorks },
    { href: '#pricing', label: copy.nav.pricing },
] as const;

type Props = {
    onMenuOpen?: () => void;
};

export function LandingNav({ onMenuOpen }: Props) {
    const [scrolled, setScrolled] = useState(false);
    const [localMenu, setLocalMenu] = useState(false);
    const openMenu = onMenuOpen ?? (() => setLocalMenu(true));

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 40);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    return (
        <header className={`mh-nav ${scrolled ? 'mh-nav-scrolled' : ''}`}>
            <div className="mh-nav-inner">
                <Link href="/" className="mh-nav-logo shrink-0" aria-label="Magic Secretary">
                    <CursorLogo size="sm" />
                </Link>

                <nav className="mh-nav-pill" aria-label="Primary">
                    {LINKS.map((link) =>
                        'route' in link && link.route ? (
                            <Link key={link.href} href={link.href} className="mh-nav-link font-display">
                                {link.label}
                            </Link>
                        ) : (
                            <a key={link.href} href={link.href} className="mh-nav-link font-display">
                                {link.label}
                            </a>
                        ),
                    )}
                </nav>

                <div className="mh-nav-actions">
                    <ThemeToggle compact className="hidden sm:inline-flex" />
                    <button
                        type="button"
                        className="mh-nav-menu-btn font-display"
                        onClick={openMenu}
                        aria-label="Open menu"
                    >
                        {copy.nav.menu}
                    </button>
                    <a href="/app" className="mh-btn mh-btn-outline mh-btn-sm hidden md:inline-flex font-display">
                        {copy.landing.tryDemo}
                    </a>
                    <a href="/api/connect/gmail" className="mh-btn mh-btn-primary mh-btn-sm font-display">
                        {copy.nav.signIn}
                    </a>
                </div>
            </div>
            {!onMenuOpen && localMenu && (
                <div className="mh-menu-overlay" role="dialog" aria-modal="true">
                    <button type="button" className="mh-menu-close" onClick={() => setLocalMenu(false)}>
                        {copy.nav.menuClose}
                    </button>
                    <nav className="mh-menu-nav">
                        {LINKS.map((link) =>
                            'route' in link && link.route ? (
                                <Link key={link.href} href={link.href} onClick={() => setLocalMenu(false)}>
                                    {link.label}
                                </Link>
                            ) : (
                                <a key={link.href} href={link.href} onClick={() => setLocalMenu(false)}>
                                    {link.label}
                                </a>
                            ),
                        )}
                    </nav>
                </div>
            )}
        </header>
    );
}
