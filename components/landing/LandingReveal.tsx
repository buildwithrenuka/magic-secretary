'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

type Variant = 'up' | 'fade' | 'scale' | 'left' | 'right';

type Props = {
    children: ReactNode;
    className?: string;
    delay?: number;
    variant?: Variant;
};

const VARIANT_CLASS: Record<Variant, string> = {
    up: '',
    fade: 'ms-reveal-fade',
    scale: 'ms-reveal-scale',
    left: 'ms-reveal-left',
    right: 'ms-reveal-right',
};

export function LandingReveal({ children, className = '', delay = 0, variant = 'up' }: Props) {
    const ref = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) setVisible(true);
            },
            { threshold: 0.08, rootMargin: '0px 0px -4% 0px' },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const style = { '--ms-delay': `${delay}ms` } as CSSProperties;

    return (
        <div
            ref={ref}
            className={`ms-reveal ${VARIANT_CLASS[variant]} ${visible ? 'ms-reveal-visible' : ''} ${className}`}
            style={style}
        >
            {children}
        </div>
    );
}
