export type LogoWordmarkSize = 'sm' | 'md' | 'lg';
export type LogoWordmarkTone = 'default' | 'executive';

type Props = {
    size?: LogoWordmarkSize;
    tone?: LogoWordmarkTone;
};

const DEFAULT_TEXT: Record<LogoWordmarkSize, string> = {
    sm: 'text-[0.95rem]',
    md: 'text-lg',
    lg: 'text-2xl',
};

const EXECUTIVE: Record<
    LogoWordmarkSize,
    { magic: string; rule: string; name: string; accent: string }
> = {
    sm: {
        magic: 'text-[0.5rem] tracking-[0.26em]',
        rule: 'w-[2.1rem]',
        name: 'text-[0.9rem] tracking-[-0.035em]',
        accent: 'text-[0.9rem]',
    },
    md: {
        magic: 'text-[0.625rem] tracking-[0.28em]',
        rule: 'w-[2.45rem]',
        name: 'text-[1.0625rem] tracking-[-0.04em]',
        accent: 'text-[1.0625rem]',
    },
    lg: {
        magic: 'text-[0.6875rem] tracking-[0.3em]',
        rule: 'w-[3rem]',
        name: 'text-[1.65rem] tracking-[-0.045em]',
        accent: 'text-[1.65rem]',
    },
};

export function LogoWordmark({ size = 'md', tone = 'default' }: Props) {
    if (tone === 'executive') {
        const s = EXECUTIVE[size];
        return (
            <span className="logo-wordmark logo-wordmark-executive flex flex-col items-start justify-center leading-none">
                <span
                    className={`font-wordmark font-medium uppercase text-cursor-text-subtle ${s.magic}`}
                >
                    Magic
                </span>
                <span
                    className={`logo-wordmark-executive__rule block h-px ${s.rule} my-[0.2rem] bg-gradient-to-r from-[var(--kin)] via-[var(--kin)] to-transparent opacity-80`}
                    aria-hidden
                />
                <span className={`font-wordmark font-semibold text-cursor-text ${s.name}`}>
                    Secret
                    <span className={`font-wordmark font-semibold italic text-cursor-accent ${s.accent}`}>
                        ary
                    </span>
                </span>
            </span>
        );
    }

    return (
        <span
            className={`logo-wordmark min-w-0 leading-tight whitespace-nowrap font-display tracking-tight ${DEFAULT_TEXT[size]}`}
        >
            <span className="text-cursor-text font-semibold">Magic</span>
            <span className="text-cursor-accent ml-1.5 font-semibold">Secretary</span>
        </span>
    );
}
