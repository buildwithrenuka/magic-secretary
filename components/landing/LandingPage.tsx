'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import Lenis from 'lenis';
import { PLANS, type PlanId } from '@/lib/plans';
import { copy } from '@/lib/copy';
import { GoogleIcon } from '@/components/ui/CursorLogo';
import { ensureRazorpayCheckoutLoaded, openRazorpayCheckout } from '@/lib/razorpayCheckout';
import { LandingHero } from '@/components/landing/LandingHero';
import { LandingNav } from '@/components/landing/LandingNav';
import { CompareTable } from '@/components/landing/CompareTable';
import { ThemeBackdrop } from '@/components/ThemeBackdrop';
import { LandingReveal } from '@/components/landing/LandingReveal';
import { ThemeToggle } from '@/components/ThemeToggle';

const { landing: L } = copy;

const INDUSTRY_PILLS = Object.entries(copy.app.personaLabels).map(([id, label]) => ({ id, label }));

const MENU_LINKS = [
    { href: '#intro', label: copy.nav.home },
    { href: '#why-us', label: copy.nav.whyUs },
    { href: '#compare', label: copy.nav.compare },
    { href: '#features', label: copy.nav.features },
    { href: '/for/founders', label: copy.nav.founders },
    { href: '#how-it-works', label: copy.nav.howItWorks },
    { href: '#pricing', label: copy.nav.pricing },
    { href: '/app', label: copy.landing.tryDemo },
];

export function LandingPage() {
    const [menuOpen, setMenuOpen] = useState(false);
    const [progress, setProgress] = useState(0);
    const [checkoutPlan, setCheckoutPlan] = useState<PlanId | null>(null);
    const [checkoutError, setCheckoutError] = useState<string | null>(null);
    const [checkoutSuccess, setCheckoutSuccess] = useState<string | null>(null);
    const [email, setEmail] = useState('');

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

    async function handlePlanSelect(planId: PlanId) {
        if (planId === 'starter') {
            window.location.href = '/api/connect/gmail';
            return;
        }
        setCheckoutPlan(planId);
        setCheckoutError(null);
        setCheckoutSuccess(null);
        try {
            await ensureRazorpayCheckoutLoaded();
            const orderRes = await fetch('/api/billing/create-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ planId, email: email || undefined }),
            });
            const order = await orderRes.json();
            if (!orderRes.ok) throw new Error(order.error ?? copy.toasts.checkoutFailed);
            const payment = await openRazorpayCheckout({
                ...order,
                name: 'Magic Secretary',
                themeColor: '#b91c3c',
            });
            const verifyRes = await fetch('/api/billing/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ planId, payment, email: email || order.prefill?.email }),
            });
            const verification = await verifyRes.json();
            if (!verifyRes.ok) throw new Error(verification.error ?? copy.toasts.checkoutFailed);
            setCheckoutSuccess(copy.toasts.checkoutConfirmed(verification.planName));
            setTimeout(() => {
                window.location.href = verification.redirectTo ?? '/api/connect/gmail?paid=1';
            }, 1500);
        } catch (err) {
            const msg = err instanceof Error ? err.message : copy.toasts.checkoutFailed;
            if (msg !== 'Payment was cancelled.') setCheckoutError(msg);
        } finally {
            setCheckoutPlan(null);
        }
    }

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
                            {MENU_LINKS.map((item, i) => (
                                <a
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMenuOpen(false)}
                                    className="ms-enter"
                                    style={{ '--ms-delay': `${100 + i * 70}ms` } as CSSProperties}
                                >
                                    {item.label}
                                </a>
                            ))}
                        </nav>
                    </div>
                )}

                <LandingHero
                    brand={L.eyebrow}
                    title={L.heroTitle}
                    titleLine2={L.heroTitleSm}
                    subtitle={
                        <>
                            {L.heroSubtitle}
                            <span className="mh-accent">{L.heroSubtitleAccent}</span>
                            {L.heroSubtitleEnd}
                        </>
                    }
                    primaryCta={{ label: L.primaryCta, href: '/api/connect/gmail' }}
                    secondaryCta={{ label: L.secondaryCta, href: '/app' }}
                    scrollHint={L.scrollHint}
                />

                <section id="features" className="ms-section">
                    <div className="ms-container">
                        <LandingReveal>
                            <p className="ms-eyebrow">{L.capabilitiesEyebrow}</p>
                            <h2 className="ms-section-title">
                                {L.capabilitiesTitle}
                                <br />
                                <span className="ms-text-dim">{L.capabilitiesTitleDim}</span>
                            </h2>
                            <div className="ms-industry-pills">
                                {INDUSTRY_PILLS.map((item, i) => {
                                    const pillClass = 'ms-industry-pill ms-enter-fade';
                                    const style = { '--ms-delay': `${320 + i * 55}ms` } as CSSProperties;
                                    if (item.id === 'startup-founder') {
                                        return (
                                            <Link
                                                key={item.id}
                                                href="/for/founders"
                                                className={`${pillClass} ms-industry-pill-link`}
                                                style={style}
                                            >
                                                {item.label}
                                            </Link>
                                        );
                                    }
                                    return (
                                        <span key={item.id} className={pillClass} style={style}>
                                            {item.label}
                                        </span>
                                    );
                                })}
                            </div>
                        </LandingReveal>

                        <div className="ms-feature-grid">
                            {L.capabilities.map((cap, i) => (
                                <LandingReveal key={cap.title} delay={i * 80}>
                                    <article className="ms-feature-card">
                                        <h3>{cap.title}</h3>
                                        <p>{cap.desc}</p>
                                    </article>
                                </LandingReveal>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="why-us" className="ms-section ms-section-cream">
                    <div className="ms-container">
                        <LandingReveal>
                            <p className="ms-eyebrow">{L.whyEyebrow}</p>
                            <h2 className="ms-section-title">
                                {L.whyTitle}
                                <br />
                                <span className="ms-text-accent">{L.whyTitleAccent}</span>
                            </h2>
                            <p className="ms-section-lead ms-why-lead">{L.whyLead}</p>
                        </LandingReveal>

                        <div className="ms-diff-grid">
                            {L.differentiators.map((item, i) => (
                                <LandingReveal key={item.title} delay={i * 90}>
                                    <article className="ms-diff-card">
                                        <span className="ms-diff-index">{String(i + 1).padStart(2, '0')}</span>
                                        <h3>{item.title}</h3>
                                        <p>{item.desc}</p>
                                    </article>
                                </LandingReveal>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="compare" className="ms-section">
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

                <section id="how-it-works" className="ms-section">
                    <div className="ms-container">
                        <LandingReveal>
                            <p className="ms-eyebrow">{L.pathEyebrow}</p>
                            <h2 className="ms-section-title">{L.pathTitle}</h2>
                        </LandingReveal>

                        <div className="ms-feature-grid" style={{ marginTop: '2rem' }}>
                            {L.steps.map((step, i) => (
                                <LandingReveal key={step.num} delay={i * 80}>
                                    <article className="ms-feature-card ms-step-card">
                                        <p className="ms-step-num">{step.num}</p>
                                        <h3>{step.title}</h3>
                                        <p>{step.desc}</p>
                                    </article>
                                </LandingReveal>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="pricing" className="ms-section">
                    <div className="ms-container">
                        <LandingReveal>
                            <p className="ms-eyebrow">{L.plansEyebrow}</p>
                            <h2 className="ms-section-title">{L.plansTitle}</h2>
                            <p className="ms-section-lead">{L.plansLead}</p>
                        </LandingReveal>

                        <LandingReveal>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder={L.receiptPlaceholder}
                                className="ms-input"
                            />
                            {checkoutError && <div className="ms-alert ms-alert-error">{checkoutError}</div>}
                            {checkoutSuccess && <div className="ms-alert ms-alert-success">{checkoutSuccess}</div>}

                            <div className="ms-pricing-grid">
                                {(Object.keys(PLANS) as PlanId[]).map((planId, i) => {
                                    const plan = PLANS[planId];
                                    return (
                                        <LandingReveal key={planId} delay={i * 100} variant="scale">
                                            <div
                                                className={`ms-price-card ${plan.popular ? 'ms-price-card-featured' : ''}`}
                                            >
                                            {plan.popular && <span className="ms-price-badge">{L.recommended}</span>}
                                            <h3>{plan.name}</h3>
                                            <div className="ms-price-amount">
                                                <span>{plan.priceLabel}</span>
                                                <small>{plan.period}</small>
                                            </div>
                                            <p>{plan.description}</p>
                                            <ul>
                                                {plan.features.map((feat) => (
                                                    <li key={feat}>{feat}</li>
                                                ))}
                                            </ul>
                                            <button
                                                type="button"
                                                onClick={() => handlePlanSelect(planId)}
                                                disabled={checkoutPlan !== null}
                                                className={
                                                    plan.popular
                                                        ? 'mh-btn mh-btn-primary w-full'
                                                        : 'mh-btn mh-btn-outline w-full'
                                                }
                                            >
                                                {checkoutPlan === planId
                                                    ? L.openingCheckout
                                                    : planId === 'starter'
                                                      ? copy.nav.signIn
                                                      : L.selectPlan(plan.name)}
                                            </button>
                                            </div>
                                        </LandingReveal>
                                    );
                                })}
                            </div>
                        </LandingReveal>
                    </div>
                </section>

                <section className="ms-cta">
                    <div className="ms-container">
                        <LandingReveal>
                            <h2 className="ms-cta-title">{L.ctaTitle}</h2>
                            <p className="ms-cta-subtitle">{L.ctaSubtitle}</p>
                            <div className="flex flex-wrap gap-3 justify-center">
                                <a href="/app" className="mh-btn mh-btn-outline mh-btn-lg font-display">
                                    {L.tryDemo}
                                </a>
                                <a href="/api/connect/gmail" className="mh-btn mh-btn-primary mh-btn-lg font-display">
                                    <GoogleIcon size={20} />
                                    {L.ctaButton}
                                    <span className="mh-btn-icon" aria-hidden>→</span>
                                </a>
                            </div>
                        </LandingReveal>
                    </div>
                </section>

                <footer id="contact" className="ms-footer">
                    <div className="ms-container">
                        <div className="ms-footer-grid">
                            <div className="ms-footer-col">
                                <p className="ms-footer-label">{L.footerProduct}</p>
                                <a href="#intro">{copy.nav.home}</a>
                                <a href="#why-us">{copy.nav.whyUs}</a>
                                <a href="#compare">{copy.nav.compare}</a>
                                <Link href="/for/founders">{copy.nav.founders}</Link>
                                <a href="#features">{copy.nav.features}</a>
                                <a href="/app">{copy.landing.tryDemo}</a>
                                <a href="#pricing">{copy.nav.pricing}</a>
                            </div>
                            <div className="ms-footer-col">
                                <p className="ms-footer-label">{L.footerBuiltOn}</p>
                                <a href="https://corsair.dev" target="_blank" rel="noreferrer">Corsair</a>
                            </div>
                            <div className="ms-footer-col">
                                <p className="ms-footer-label">{L.footerContact}</p>
                                <a href="mailto:hello@magicsecretary.online">hello@magicsecretary.online</a>
                            </div>
                            <div className="ms-footer-col">
                                <p className="ms-footer-label">{L.footerLegal}</p>
                                <Link href="/privacy">{L.footerPrivacy}</Link>
                                <Link href="/terms">{L.footerTerms}</Link>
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
