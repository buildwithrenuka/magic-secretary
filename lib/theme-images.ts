/**
 * Theme-aware backdrop art — free Unsplash vector illustrations (Japanese).
 * Landing / marketing only; post-login uses solid workspace surfaces.
 * @see https://unsplash.com/license
 */
export const themeImages = {
    /** Marketing landing (features, pricing scroll) */
    app: {
        dark: 'https://images.unsplash.com/vector-1741061132366-1a129bfb44e5?q=80&w=2070&auto=format&fit=crop',
        light: 'https://images.unsplash.com/vector-1750426724736-56d459a42cc3?q=80&w=2070&auto=format&fit=crop',
    },
    /** Landing hero only */
    hero: {
        dark: 'https://images.unsplash.com/vector-1741061132366-1a129bfb44e5?q=80&w=2070&auto=format&fit=crop',
        light: 'https://images.unsplash.com/vector-1758199808614-fa4f21866080?q=80&w=2070&auto=format&fit=crop',
    },
} as const;

export type ThemeImageVariant = keyof typeof themeImages;
