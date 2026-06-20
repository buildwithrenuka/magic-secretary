import { NextRequest, NextResponse } from 'next/server';
import { getUrgencySettings, saveUrgencySettings } from '@/lib/urgency-settings';
import { isSmsConfigured } from '@/lib/sms-service';
import { discoverTwilioFromNumber, sendTestSms } from '@/lib/sms-test';
import { withTenantSession } from '@/lib/session';

export async function POST(req: NextRequest) {
    return withTenantSession(req, async () => {
    try {
        const body = await req.json().catch(() => ({}));
        const settings = await getUrgencySettings();
        const phone = (body.phone as string | undefined)?.trim() || settings.smsPhone;

        if (!phone) {
            return NextResponse.json(
                { error: 'Add your mobile number in SMS settings first.' },
                { status: 400 },
            );
        }

        if (!process.env.TWILIO_FROM_NUMBER) {
            const discovered = await discoverTwilioFromNumber();
            if (discovered) {
                process.env.TWILIO_FROM_NUMBER = discovered;
            }
        }

        const result = await sendTestSms(phone);
        if (!result.sent) {
            return NextResponse.json({ error: result.error, smsConfigured: isSmsConfigured() }, { status: 502 });
        }

        return NextResponse.json({
            success: true,
            smsConfigured: isSmsConfigured(),
            from: process.env.TWILIO_FROM_NUMBER,
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Test SMS failed';
        return NextResponse.json({ error: message }, { status: 500 });
    }
    });
}

/** Save phone + enable SMS in one step for setup */
export async function PUT(req: NextRequest) {
    return withTenantSession(req, async () => {
    try {
        const body = await req.json();
        const phone = String(body.phone ?? '').trim();
        if (!phone) {
            return NextResponse.json({ error: 'phone required' }, { status: 400 });
        }
        const settings = await saveUrgencySettings({
            smsEnabled: true,
            smsPhone: phone,
            smsOnP1: true,
        });
        return NextResponse.json({ settings, smsConfigured: isSmsConfigured() });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to save phone';
        return NextResponse.json({ error: message }, { status: 500 });
    }
    });
}
