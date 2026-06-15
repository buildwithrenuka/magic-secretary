export function parseTwilioErrorCode(code: number): string | null {
    if (code === 30044) {
        return 'SMS too long for Twilio trial (one short segment only). We shortened alerts — refresh inbox to retry, or upgrade Twilio.';
    }
    if (code === 21608) {
        return 'Twilio trial: verify +918359874229 in the Twilio console, then retry.';
    }
    if (code === 21211) {
        return 'Invalid phone number. Use 10-digit Indian mobile or +91…';
    }
    if (code === 21606) {
        return 'This Twilio number cannot SMS India yet. Check geo permissions in Twilio.';
    }
    return null;
}

export function parseTwilioError(raw: string): string {
    try {
        const json = JSON.parse(raw) as { message?: string; code?: number };
        const fromCode = json.code ? parseTwilioErrorCode(json.code) : null;
        if (fromCode) return fromCode;
        if (json.message) return json.message;
    } catch {
        // fall through
    }
    return raw.slice(0, 240) || 'Twilio request failed';
}
