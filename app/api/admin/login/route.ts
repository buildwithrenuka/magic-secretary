import { NextRequest, NextResponse } from 'next/server';
import {
    adminCookieOptions,
    ADMIN_COOKIE,
    adminSecretConfigured,
    createAdminSessionToken,
    isAdminAuthenticated,
    verifyAdminPassword,
} from '@/lib/admin-auth';

export async function GET() {
    const authenticated = await isAdminAuthenticated();
    return NextResponse.json({
        authenticated,
        configured: adminSecretConfigured(),
    });
}

export async function POST(req: NextRequest) {
    if (!adminSecretConfigured()) {
        return NextResponse.json(
            { error: 'ADMIN_SECRET is not configured on the server.' },
            { status: 503 },
        );
    }

    const body = await req.json();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!verifyAdminPassword(password)) {
        return NextResponse.json({ error: 'Invalid admin password' }, { status: 401 });
    }

    const token = createAdminSessionToken();
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE, token, adminCookieOptions());
    return res;
}
