import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE = 'ms_admin_session';
export const VISITOR_COOKIE = 'ms_vid';
const SESSION_VALUE = 'magic-secretary-admin-v1';

export function adminSecretConfigured(): boolean {
    return Boolean(process.env.ADMIN_SECRET?.trim());
}

export function createAdminSessionToken(): string {
    const secret = process.env.ADMIN_SECRET?.trim();
    if (!secret) return '';
    return createHmac('sha256', secret).update(SESSION_VALUE).digest('hex');
}

export function verifyAdminPassword(password: string): boolean {
    const secret = process.env.ADMIN_SECRET?.trim();
    if (!secret) return false;
    const a = Buffer.from(password);
    const b = Buffer.from(secret);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
    if (!adminSecretConfigured()) {
        return process.env.NODE_ENV !== 'production';
    }

    const jar = await cookies();
    const token = jar.get(ADMIN_COOKIE)?.value;
    if (!token) return false;

    const expected = createAdminSessionToken();
    if (token.length !== expected.length) return false;

    try {
        return timingSafeEqual(Buffer.from(token), Buffer.from(expected));
    } catch {
        return false;
    }
}

export function adminCookieOptions(maxAgeSeconds = 60 * 60 * 24) {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax' as const,
        path: '/',
        maxAge: maxAgeSeconds,
    };
}
