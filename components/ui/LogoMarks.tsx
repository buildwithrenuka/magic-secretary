'use client';

import { useId, type ReactNode } from 'react';

type MarkProps = {
    size?: number;
    className?: string;
    variant?: 'default' | 'flat';
};

const GRADIENT = { from: '#e85d6a', to: '#b91c3c' };
const VERMILLION = '#d63b4a';
const PEARL = '#faf6f0';
const GOLD = '#c9a227';

function MarkShell({
    size = 28,
    className = '',
    variant = 'default',
    gid,
    children,
}: MarkProps & { gid: string; children: ReactNode }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 40 40"
            fill="none"
            aria-hidden
            className={`logo-mark shrink-0 ${className}`}
        >
            <defs>
                <linearGradient id={gid} x1="8" y1="8" x2="32" y2="34" gradientUnits="userSpaceOnUse">
                    <stop stopColor={GRADIENT.from} />
                    <stop offset="1" stopColor={GRADIENT.to} />
                </linearGradient>
            </defs>
            {variant === 'default' && (
                <rect
                    x="4"
                    y="4"
                    width="32"
                    height="32"
                    rx="7"
                    className="fill-[var(--cursor-bg-elevated,#1a1714)] stroke-[var(--cursor-border-subtle,rgba(214,59,74,0.2))]"
                    strokeWidth="1"
                />
            )}
            {children}
        </svg>
    );
}

/** Executive silhouette — profile, updo, power lapels, pearl pin. */
export function ExecutiveMark(props: MarkProps) {
    const gid = useId();
    return (
        <MarkShell {...props} gid={gid}>
            <circle
                cx="27.8"
                cy="10.8"
                r="4"
                stroke={`url(#${gid})`}
                strokeWidth="1.9"
                fill="rgba(250,246,240,0.07)"
            />
            <path
                d="M24.8 10.5 Q20.5 8.8 17.2 11.2"
                stroke={`url(#${gid})`}
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
            />
            <path
                d="M16.8 12.2 Q14.5 14.8 14.6 17.8 Q14.7 20.2 16.4 21.2 Q18.2 22.3 17.8 24.5 Q17.4 26.6 16.2 27.8"
                stroke={`url(#${gid})`}
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
            />
            <path d="M16.2 27.8 V31.2" stroke={`url(#${gid})`} strokeWidth="2.1" strokeLinecap="round" />
            <path
                d="M8.5 32 Q13 29.5 16.2 31"
                stroke={`url(#${gid})`}
                strokeWidth="2.1"
                strokeLinecap="round"
                fill="none"
            />
            <path
                d="M16.2 27.8 L20 34.5 L26.5 29.8"
                stroke={`url(#${gid})`}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="rgba(250,246,240,0.05)"
            />
            <circle cx="18.8" cy="28.2" r="2.2" fill={PEARL} />
            <circle cx="18.8" cy="28.2" r="2.2" fill={VERMILLION} fillOpacity="0.3" />
            <circle
                cx="18.8"
                cy="28.2"
                r="3.1"
                fill="none"
                stroke={GOLD}
                strokeWidth="0.7"
                opacity="0.9"
            />
            <path
                d="M15.6 18.2 L13.8 17.4"
                stroke={PEARL}
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.8"
            />
        </MarkShell>
    );
}

export function LogoMark(props: MarkProps) {
    return <ExecutiveMark {...props} />;
}

/** @deprecated Use ExecutiveMark or LogoMark. */
export const SecretaryMark = ExecutiveMark;
