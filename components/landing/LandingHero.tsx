'use client';

import type { CSSProperties } from 'react';
import { GoogleIcon } from '@/components/ui/CursorLogo';
import { ThemeBackdrop } from '@/components/ThemeBackdrop';
import { themeImages } from '@/lib/theme-images';
import { copy } from '@/lib/copy';

const L = copy.landing;

/** @deprecated Use themeImages.hero */
export const LANDING_HERO_IMAGE = themeImages.hero.dark;

type Props = {
    brand: string;
    title: string;
    titleLine2?: string;
    subtitle: React.ReactNode;
    primaryCta: { label: string; href: string };
    secondaryCta: { label: string; href: string };
    scrollHint: string;
};

function HeroBackground() {
    return <ThemeBackdrop variant="hero" priority />;
}

function HeroGlimpse() {
    const rows = [L.previewP1, L.previewP2, L.previewP3];
    return (
        <aside className="ls-hero-glimpse ms-enter-scale" style={{ '--ms-delay': '520ms' } as CSSProperties} aria-label={L.previewLabel}>
            <div className="ls-glimpse-chrome">
                <span className="ls-glimpse-dot" />
                <span className="ls-glimpse-dot" />
                <span className="ls-glimpse-dot" />
            </div>
            <p className="ls-glimpse-label">{L.previewLabel}</p>
            <p className="ls-glimpse-queue">{L.previewQueue}</p>
            <ul className="ls-glimpse-rows">
                {rows.map((row, i) => (
                    <li key={row} style={{ '--ms-index': i } as CSSProperties}>
                        {row}
                    </li>
                ))}
            </ul>
            <p className="ls-glimpse-agent">{L.previewAgent}</p>
            <p className="ls-glimpse-urgency">{L.previewUrgency}</p>
        </aside>
    );
}

export function LandingHero({
    brand,
    title,
    titleLine2,
    subtitle,
    primaryCta,
    secondaryCta,
    scrollHint,
}: Props) {
    return (
        <section id="intro" className="mh-hero">
            <HeroBackground />
            <div className="mh-hero-vignette" aria-hidden />

            <div className="mh-hero-content">
                <div className="mh-hero-copy">
                    <p className="mh-brand ms-enter" style={{ '--ms-delay': '80ms' } as CSSProperties}>{brand}</p>
                    <h1 className="mh-hero-title ms-enter" style={{ '--ms-delay': '160ms' } as CSSProperties}>
                        {title}
                        {titleLine2 && (
                            <>
                                <br />
                                <span className="mh-hero-title-accent">{titleLine2}</span>
                            </>
                        )}
                    </h1>
                    <p className="mh-hero-sub ms-enter" style={{ '--ms-delay': '280ms' } as CSSProperties}>{subtitle}</p>
                    <div className="mh-hero-actions ms-enter" style={{ '--ms-delay': '400ms' } as CSSProperties}>
                        <a href={primaryCta.href} className="mh-btn mh-btn-primary ms-press">
                            <GoogleIcon size={18} />
                            {primaryCta.label}
                        </a>
                        <a href={secondaryCta.href} className="mh-btn mh-btn-outline ms-press">
                            {secondaryCta.label}
                        </a>
                    </div>
                </div>
                <HeroGlimpse />
            </div>

            <a href="#features" className="mh-scroll-hint ms-enter-fade" style={{ '--ms-delay': '900ms' } as CSSProperties}>
                <span>{scrollHint}</span>
                <span className="mh-scroll-icon" aria-hidden>↓</span>
            </a>
        </section>
    );
}
