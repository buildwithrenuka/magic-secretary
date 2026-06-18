'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import Lenis from 'lenis';
import { copy } from '@/lib/copy';
import { GoogleIcon } from '@/components/ui/CursorLogo';
import { LandingHero } from '@/components/landing/LandingHero';
import { LandingNav } from '@/components/landing/LandingNav';
import { CompareTable } from '@/components/landing/CompareTable';
import { ThemeBackdrop } from '@/components/ThemeBackdrop';
import { LandingReveal } from '@/components/landing/LandingReveal';
import { ThemeToggle } from '@/components/ThemeToggle';

const F = copy.founderLanding;
const L = copy.landing;

const FOUNDER_DEMO_HREF = '/app?persona=startup-founder';

const MENU_LINKS = [
    { href: '#intro', label: copy.nav.home },
    { href: '#scenarios', label: F.scenariosEyebrow },
    { href: '#compare', label: copy.nav.compare },
    { href: '/', label: 'All industries', route: true },
    { href: FOUNDER_DEMO_HREF, label: F.primaryCta, route: true },
];

export function FounderLandingPage() {
    const [menuOpen, setMenuOpen] = useState(false);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const lenis = new Lenis({ duration: 1.2, smoothWheel: true });
        const raf = (time: number) => {
            lenis.raf(time);
            requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);

        const onScroll = () => {
            const doc = document.documentElement;
            const pct = doc.scrollTop / (doc.scrollHeight - doc.clientHeight);
            setProgress(Math.min(1, Math.max(0, pct)));
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();

        return () => {
            lenis.destroy();
            window.removeEventListener('scroll', onScroll);
        };
    }, []);

    useEffect(() => {
        if (!menuOpen) return;
        document.body.style.overflow = 'hidden';
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setMenuOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', onKey);
        };
    }, [menuOpen]);

    return (
        <div className="ms-page mh-page">
            <ThemeBackdrop variant="app" />
            <div className="ms-page-content">
                <div className="ms-progress" aria-hidden>
                    <div className="ms-progress-fill" style={{ transform: `scaleX(${progress})` }} />
                </div>

                <LandingNav onMenuOpen={() => setMenuOpen(true)} />

                {menuOpen && (
                    <div className="mh-menu-overlay ms-menu-overlay" role="dialog" aria-modal="true">
                        <button type="button" className="mh-menu-close" onClick={() => setMenuOpen(false)}>
                            {copy.nav.menuClose}
                        </button>
                        <div className="mb-6 flex justify-center">
                            <ThemeToggle />
                        </div>
                        <nav className="mh-menu-nav">
                            {MENU_LINKS.map((item, i) =>
                                'route' in item && item.route ? (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => setMenuOpen(false)}
                                        className="ms-enter"
                                        style={{ '--ms-delay': `${100 + i * 70}ms` } as CSSProperties}
                                    >
                                        {item.label}
                                    </Link>
                                ) : (
                                    <a
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => setMenuOpen(false)}
                                        className="ms-enter"
                                        style={{ '--ms-delay': `${100 + i * 70}ms` } as CSSProperties}
                                    >
                                        {item.label}
                                    </a>
                                ),
                            )}
                        </nav>
                    </div>
                )}

                <LandingHero
                    brand={F.eyebrow}
                    title={F.heroTitle}
                    titleLine2={F.heroTitleSm}
                    subtitle={
                        <>
                            {F.heroSubtitle}
                            <span className="mh-accent">{F.heroSubtitleAccent}</span>
                            {F.heroSubtitleEnd}
                        </>
                    }
                    primaryCta={{ label: F.primaryCta, href: FOUNDER_DEMO_HREF }}
                    secondaryCta={{ label: F.secondaryCta, href: '/api/connect/gmail' }}
                    scrollHint={L.scrollHint}
                />

                <section id="scenarios" className="ms-section">
                    <div className="ms-container">
                        <LandingReveal>
                            <p className="ms-eyebrow">{F.scenariosEyebrow}</p>
                            <h2 className="ms-section-title">
                                {F.scenariosTitle}
                                <br />
                                <span className="ms-text-dim">{F.scenariosTitleDim}</span>
                            </h2>
                            <p className="ms-section-lead">{F.scenariosLead}</p>
                        </LandingReveal>

                        <div className="ms-founder-scenario-grid">
                            {F.scenarios.map((s, i) => (
                                <LandingReveal key={s.title} delay={i * 70}>
                                    <article className="ms-founder-scenario-card">
                                        <span className={`priority-${s.priority.toLowerCase()} ms-founder-priority`}>
                                            {s.priority}
                                        </span>
                                        <h3>{s.title}</h3>
                                        <p className="ms-founder-subject">{s.subject}</p>
                                        <p>{s.detail}</p>
                                    </article>
                                </LandingReveal>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="compare" className="ms-section ms-section-cream">
                    <div className="ms-container">
                        <LandingReveal>
                            <p className="ms-eyebrow">{L.compareEyebrow}</p>
                            <h2 className="ms-section-title">
                                {L.compareTitle}
                                <br />
                                <span className="ms-text-accent">{L.compareTitleAccent}</span>
                            </h2>
                            <p className="ms-section-lead ms-why-lead">{L.compareLead}</p>
                        </LandingReveal>
                        <LandingReveal delay={80}>
                            <CompareTable />
                        </LandingReveal>
                    </div>
                </section>

                <section className="ms-cta">
                    <div className="ms-container">
                        <LandingReveal>
                            <h2 className="ms-cta-title">{F.ctaTitle}</h2>
                            <p className="ms-cta-subtitle">{F.ctaSubtitle}</p>
                            <div className="flex flex-wrap gap-3 justify-center">
                                <Link href={FOUNDER_DEMO_HREF} className="mh-btn mh-btn-primary mh-btn-lg font-display">
                                    {F.primaryCta}
                                </Link>
                                <a href="/api/connect/gmail" className="mh-btn mh-btn-outline mh-btn-lg font-display">
                                    <GoogleIcon size={20} />
                                    {F.secondaryCta}
                                </a>
                            </div>
                        </LandingReveal>
                    </div>
                </section>

                <footer className="ms-footer">
                    <div className="ms-container">
                        <div className="ms-footer-grid">
                            <div className="ms-footer-col">
                                <p className="ms-footer-label">{L.footerLegal}</p>
                                <Link href="/privacy">{L.footerPrivacy}</Link>
                                <Link href="/terms">{L.footerTerms}</Link>
                            </div>
                            <div className="ms-footer-col">
                                <p className="ms-footer-label">{L.footerContact}</p>
                                <a href="mailto:hello@magicsecretary.online">hello@magicsecretary.online</a>
                            </div>
                        </div>
                        <div className="ms-footer-bottom">
                            <p>{L.copyright(new Date().getFullYear())}</p>
                            <p className="ms-footer-tagline">{L.footerTagline}</p>
                        </div>
                    </div>
                </footer>
            </div>
        </div>
    );
}
