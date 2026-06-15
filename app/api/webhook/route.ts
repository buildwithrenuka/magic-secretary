import { processWebhook } from 'corsair';
import { NextRequest, NextResponse } from 'next/server';
import { corsair } from '@/src/server/corsair';
import { DEFAULT_TENANT } from '@/src/server/corsair';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
    const headers: Record<string, string> = {};
    request.headers.forEach((value, key) => {
        headers[key] = value;
    });

    const body = request.headers.get('content-type')?.includes('application/json')
        ? await request.json()
        : await request.text();

    const tenantId = request.nextUrl.searchParams.get('tenantId') ?? DEFAULT_TENANT;

    const result = await processWebhook(corsair, headers, body, { tenantId });

    if (!result.response) {
        return NextResponse.json({ success: false }, { status: 404 });
    }

    return NextResponse.json(result.response);
}
