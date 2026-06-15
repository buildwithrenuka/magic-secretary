import { LogoMark } from '@/components/ui/LogoMarks';
import { LogoWordmark, type LogoWordmarkTone } from '@/components/ui/LogoWordmark';

export { SecretaryMark, LogoMark, ExecutiveMark } from '@/components/ui/LogoMarks';
export { LogoWordmark, type LogoWordmarkTone, type LogoWordmarkSize } from '@/components/ui/LogoWordmark';

type LogoProps = {
    size?: 'sm' | 'md' | 'lg';
    showText?: boolean;
    tone?: LogoWordmarkTone;
};

const MARK_SIZE = { sm: 24, md: 28, lg: 36 } as const;
const LOCKUP_GAP = { sm: 'gap-2', md: 'gap-2.5', lg: 'gap-3' } as const;

export function CursorLogo({ size = 'md', showText = true, tone = 'executive' }: LogoProps) {
    return (
        <div className={`flex items-center min-w-0 ${LOCKUP_GAP[size]}`}>
            <LogoMark size={MARK_SIZE[size]} />
            {showText && <LogoWordmark size={size} tone={tone} />}
        </div>
    );
}

export function GoogleIcon({ size = 18 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
        </svg>
    );
}
