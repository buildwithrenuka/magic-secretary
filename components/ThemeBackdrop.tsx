'use client';

import Image from 'next/image';
import { themeImages } from '@/lib/theme-images';

type Variant = 'app' | 'hero';

type Props = {
    variant?: Variant;
    priority?: boolean;
};

export function ThemeBackdrop({ variant = 'app', priority = false }: Props) {
    const images = themeImages[variant];

    if (variant === 'hero') {
        return (
            <div className="ls-hero-scene" aria-hidden>
                <div className="ls-hero-scene-inner">
                    <Image
                        src={images.dark}
                        alt=""
                        fill
                        priority={priority}
                        sizes="100vw"
                        className="ls-hero-photo theme-bg-dark theme-bg-illustration"
                    />
                    <Image
                        src={images.light}
                        alt=""
                        fill
                        priority={priority}
                        sizes="100vw"
                        className="ls-hero-photo theme-bg-light theme-bg-illustration"
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="app-mesh" aria-hidden>
            <Image
                src={images.dark}
                alt=""
                fill
                sizes="100vw"
                priority={priority}
                className="app-mesh-photo theme-bg-dark theme-bg-illustration"
            />
            <Image
                src={images.light}
                alt=""
                fill
                sizes="100vw"
                priority={priority}
                className="app-mesh-photo theme-bg-light theme-bg-illustration"
            />
            <div className="app-mesh-overlay" />
            <div className="app-mesh-vignette" />
        </div>
    );
}
