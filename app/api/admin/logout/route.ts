import { NextResponse } from 'next/server';
import { adminCookieOptions, ADMIN_COOKIE } from '@/lib/admin-auth';

export async function POST() {
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE, '', { ...adminCookieOptions(0), maxAge: 0 });
    return res;
}
