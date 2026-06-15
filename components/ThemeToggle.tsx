'use client';

import { copy } from '@/lib/copy';
import { useTheme } from '@/components/ThemeProvider';

type Props = {
    className?: string;
    compact?: boolean;
};

export function ThemeToggle({ className = '', compact }: Props) {
    const { theme, toggleTheme, mounted } = useTheme();
    const T = copy.theme;

    if (!mounted) {
        return (
            <button
                type="button"
                className={`theme-toggle ${className}`}
                aria-label={T.toggle}
                disabled
            >
                <span className="theme-toggle-icon" aria-hidden>◐</span>
                {!compact && <span className="theme-toggle-label">{T.toggle}</span>}
            </button>
        );
    }

    const isLight = theme === 'light';

    return (
        <button
            type="button"
            className={`theme-toggle ${className}`}
            onClick={toggleTheme}
            aria-label={isLight ? T.switchToDark : T.switchToLight}
            title={isLight ? T.switchToDark : T.switchToLight}
        >
            <span className="theme-toggle-icon" aria-hidden>
                {isLight ? '☀' : '☾'}
            </span>
            {!compact && (
                <span className="theme-toggle-label">{isLight ? T.light : T.dark}</span>
            )}
        </button>
    );
}
