import type { SmsResult } from './sms-service';
import { isSmsConfigured } from './sms-service';
import { sendTwilioSms } from './twilio-client';

function normalizePhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (phone.startsWith('+')) return `+${digits}`;
    if (digits.length === 10) return `+91${digits}`;
    return `+${digits}`;
}

export async function sendTestSms(toPhone: string): Promise<SmsResult> {
    const to = normalizePhone(toPhone);
    if (!to || to.length < 11) {
        return { sent: false, error: 'Valid mobile number required (e.g. 8359874229)' };
    }

    if (!isSmsConfigured()) {
        return {
            sent: false,
            error: 'Twilio is not fully configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER in .env, then restart the app.',
        };
    }

    const from = process.env.TWILIO_FROM_NUMBER!;
    return sendTwilioSms(to, from, 'Magic Secretary test OK');
}

export async function discoverTwilioFromNumber(): Promise<string | null> {
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) return null;
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/IncomingPhoneNumbers.json?PageSize=5`, {
        headers: {
            Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
        },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { incoming_phone_numbers?: { phone_number?: string }[] };
    return data.incoming_phone_numbers?.[0]?.phone_number ?? null;
}
