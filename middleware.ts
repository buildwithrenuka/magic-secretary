import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/** Google Search Console HTML-file verification (exact path, no .html strip). */
export function middleware(request: NextRequest) {
    if (request.nextUrl.pathname === '/googlec5f14c0b01878c77.html') {
        return new NextResponse('google-site-verification: googlec5f14c0b01878c77.html\n', {
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
    }
    return NextResponse.next();
}

export const config = {
    matcher: '/googlec5f14c0b01878c77.html',
};
