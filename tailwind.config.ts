import type { Config } from 'tailwindcss';

const config: Config = {
    content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}'],
    theme: {
        extend: {
            colors: {
                cursor: {
                    bg: 'var(--cursor-bg)',
                    elevated: 'var(--cursor-bg-elevated)',
                    subtle: 'var(--cursor-bg-subtle)',
                    hover: 'var(--cursor-bg-hover)',
                    border: 'var(--cursor-border)',
                    text: 'var(--cursor-text)',
                    muted: 'var(--cursor-text-muted)',
                    accent: 'var(--cursor-accent)',
                    secondary: 'var(--cursor-accent-secondary)',
                    cream: 'var(--mh-cream)',
                    warning: 'var(--cursor-warning)',
                    danger: 'var(--cursor-danger)',
                },
            },
            fontFamily: {
                sans: ['var(--font-noto-sans)', 'Noto Sans JP', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                display: ['var(--font-noto-serif)', 'Noto Serif JP', 'ui-serif', 'Georgia', 'serif'],
                body: ['var(--font-noto-sans)', 'Noto Sans JP', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                wordmark: ['var(--font-wordmark)', 'Cormorant Garamond', 'ui-serif', 'Georgia', 'serif'],
                mono: ['ui-monospace', 'Cascadia Code', 'SF Mono', 'Menlo', 'monospace'],
            },
            borderRadius: {
                cursor: '10px',
                'cursor-lg': '14px',
            },
            animation: {
                'thinking-dot': 'thinkingDot 1.4s infinite ease-in-out both',
                'orb-float': 'appOrbFloat 18s ease-in-out infinite',
            },
            keyframes: {
                thinkingDot: {
                    '0%, 80%, 100%': { transform: 'scale(0.6)', opacity: '0.4' },
                    '40%': { transform: 'scale(1)', opacity: '1' },
                },
                appOrbFloat: {
                    '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
                    '33%': { transform: 'translate(24px, -18px) scale(1.05)' },
                    '66%': { transform: 'translate(-16px, 12px) scale(0.96)' },
                },
            },
        },
    },
    plugins: [],
};

export default config;
