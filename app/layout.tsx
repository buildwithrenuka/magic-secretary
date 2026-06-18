import type { Metadata } from 'next';
import { Cormorant_Garamond, Noto_Sans_JP, Noto_Serif_JP } from 'next/font/google';
import { copy } from '@/lib/copy';
import { ThemeProvider } from '@/components/ThemeProvider';
import { UsageTracker } from '@/components/UsageTracker';
import './globals.css';

const notoSans = Noto_Sans_JP({
    subsets: ['latin'],
    variable: '--font-noto-sans',
    display: 'swap',
    weight: ['300', '400', '500', '700'],
});

const notoSerif = Noto_Serif_JP({
    subsets: ['latin'],
    variable: '--font-noto-serif',
    display: 'swap',
    weight: ['400', '600', '700'],
});

const cormorant = Cormorant_Garamond({
    subsets: ['latin'],
    variable: '--font-wordmark',
    display: 'swap',
    weight: ['500', '600'],
    style: ['normal', 'italic'],
});

const themeInitScript = `(function(){try{var t=localStorage.getItem('ms-theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);return;}document.documentElement.setAttribute('data-theme',window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;

export const metadata: Metadata = {
    title: copy.meta.title,
    description: copy.meta.description,
    verification: {
        google: 'googlec5f14c0b01878c77',
    },
    icons: {
        icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
        apple: [{ url: '/apple-icon.svg', type: 'image/svg+xml' }],
    },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={`${notoSans.variable} ${notoSerif.variable} ${cormorant.variable}`} suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
            </head>
            <body className="bg-cursor-bg text-cursor-text antialiased font-sans text-[15px] leading-relaxed">
                <ThemeProvider>
                    <UsageTracker />
                    {children}
                </ThemeProvider>
            </body>
        </html>
    );
}
