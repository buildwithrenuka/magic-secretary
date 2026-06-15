import type { EmailAnalysis, EmailItem } from './types';
import { subjectHasP1Escalation } from './triage-rules';
import { discoverTwilioFromNumber } from './sms-test';
import { sendTwilioSms, toGsm7, TRIAL_SMS_MAX_BODY } from './twilio-client';

export type SmsResult = {
    sent: boolean;
    simulated?: boolean;
    error?: string;
};

function normalizePhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (phone.startsWith('+')) return `+${digits}`;
    if (digits.length === 10) return `+91${digits}`;
    return `+${digits}`;
}

export function isSmsConfigured(): boolean {
    return Boolean(
        process.env.TWILIO_ACCOUNT_SID &&
            process.env.TWILIO_AUTH_TOKEN &&
            process.env.TWILIO_FROM_NUMBER,
    );
}

function buildSmsBody(email: EmailItem): string {
    const from = toGsm7(email.from).split(' ')[0] || 'Sender';
    const subject = toGsm7(email.subject);
    return `P1 ${from}: ${subject}`.slice(0, TRIAL_SMS_MAX_BODY);
}

export async function sendUrgentSms(
    toPhone: string,
    email: EmailItem,
    _analysis: EmailAnalysis,
): Promise<SmsResult> {
    return sendUrgentSmsRaw(toPhone, email, '');
}

export async function sendUrgentSmsRaw(
    toPhone: string,
    email: EmailItem,
    _summary: string,
): Promise<SmsResult> {
    const to = normalizePhone(toPhone);
    if (!to || to.length < 11) {
        return { sent: false, error: 'Valid mobile number required (e.g. +91XXXXXXXXXX)' };
    }

    const body = buildSmsBody(email);

    if (!isSmsConfigured()) {
        console.info('[sms-simulated]', to, body);
        return { sent: true, simulated: true };
    }

    let from = process.env.TWILIO_FROM_NUMBER;
    if (!from) {
        from = (await discoverTwilioFromNumber()) ?? '';
        if (from) process.env.TWILIO_FROM_NUMBER = from;
    }
    if (!from) {
        return {
            sent: false,
            error: 'No Twilio sender number. Add TWILIO_FROM_NUMBER in .env or buy a number in Twilio.',
        };
    }

    return sendTwilioSms(to, from, body);
}

export function isBurningPriority(analysis: EmailAnalysis): boolean {
    return analysis.priority === 'P1';
}

export function emailQualifiesForSms(email: EmailItem, analysis?: EmailAnalysis): boolean {
    if (analysis && isBurningPriority(analysis)) return true;
    return subjectHasP1Escalation(email.subject);
}
