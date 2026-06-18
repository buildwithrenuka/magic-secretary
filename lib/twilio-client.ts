import { parseTwilioError, parseTwilioErrorCode } from './twilio-errors';

export type TwilioSendResult = {
    sent: boolean;
    simulated?: boolean;
    error?: string;
    messageSid?: string;
};

/** Trial accounts prepend ~38 chars; keep body in one GSM segment. */
export const TRIAL_SMS_MAX_BODY = 100;

export function toGsm7(text: string): string {
    return text
        .replace(/[·—–]/g, '-')
        .replace(/[^\x20-\x7E]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function twilioAuthHeader(): string | null {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    if (!sid || !token) return null;
    return `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`;
}

type TwilioMessage = {
    sid?: string;
    status?: string;
    error_code?: number | null;
    error_message?: string | null;
};

async function fetchMessage(sid: string): Promise<TwilioMessage | null> {
    const auth = twilioAuthHeader();
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    if (!auth || !accountSid) return null;

    const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages/${sid}.json`,
        { headers: { Authorization: auth } },
    );
    if (!res.ok) return null;
    return (await res.json()) as TwilioMessage;
}

// Kept deliberately short: when an inbox scan fires several P1 alerts at once, long
// per-message delivery polling stacks up and trips the Worker CPU limit (Error 1102).
// Two quick checks still catch immediate trial failures (unverified number, body too long).
async function waitForDelivery(sid: string, attempts = 2, delayMs = 800): Promise<TwilioMessage | null> {
    for (let i = 0; i < attempts; i++) {
        const msg = await fetchMessage(sid);
        if (!msg?.status) return msg;

        if (msg.status === 'failed' || msg.status === 'undelivered') return msg;
        if (msg.status === 'delivered' || msg.status === 'sent') return msg;

        if (i < attempts - 1) {
            await new Promise((r) => setTimeout(r, delayMs));
        }
    }
    return fetchMessage(sid);
}

export async function sendTwilioSms(to: string, from: string, body: string): Promise<TwilioSendResult> {
    const auth = twilioAuthHeader();
    const sid = process.env.TWILIO_ACCOUNT_SID;
    if (!auth || !sid) {
        return { sent: false, error: 'Twilio credentials missing' };
    }

    const safeBody = toGsm7(body).slice(0, TRIAL_SMS_MAX_BODY);
    if (!safeBody) {
        return { sent: false, error: 'SMS body is empty after formatting' };
    }

    const params = new URLSearchParams({
        To: to,
        From: from,
        Body: safeBody,
    });

    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: {
            Authorization: auth,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
    });

    if (!res.ok) {
        const err = await res.text();
        return { sent: false, error: parseTwilioError(err) };
    }

    const created = (await res.json()) as TwilioMessage;
    const messageSid = created.sid;
    if (!messageSid) {
        return { sent: false, error: 'Twilio accepted the request but returned no message id' };
    }

    const final = await waitForDelivery(messageSid);
    if (!final) {
        return { sent: true, messageSid };
    }

    if (final.status === 'failed' || final.status === 'undelivered' || final.error_code) {
        const codeMsg = final.error_code ? parseTwilioErrorCode(final.error_code) : null;
        return {
            sent: false,
            error: codeMsg ?? final.error_message ?? `SMS delivery failed (${final.status})`,
            messageSid,
        };
    }

    return { sent: true, messageSid };
}
