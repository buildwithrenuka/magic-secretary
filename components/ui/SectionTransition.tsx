'use client';

import type { ReactNode } from 'react';

type Props = {
    id: string;
    children: ReactNode;
    className?: string;
};

/** Re-mounts children with a short enter animation when `id` changes (e.g. nav section). */
export function SectionTransition({ id, children, className = '' }: Props) {
    return (
        <div key={id} className={`ms-section-enter ${className}`}>
            {children}
        </div>
    );
}
