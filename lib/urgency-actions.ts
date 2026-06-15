import type { EmailAnalysis, EmailItem, UrgencyActionResult } from './types';
import {
    clearDemoSmsLocks,
    getUrgencySettings,
    isOooActive,
    markOooSent,
    markSmsSent,
    wasOooSent,
    wasSmsSent,
} from './urgency-settings';
import { sendOooReply } from './ooo-service';
import { emailQualifiesForSms, isSmsConfigured, sendUrgentSms, sendUrgentSmsRaw } from './sms-service';
import { subjectHasP1Escalation } from './triage-rules';

export type { UrgencyActionResult } from './types';

const INBOX_BATCH = 20;

export async function runOooForEmail(email: EmailItem): Promise<UrgencyActionResult> {
    const settings = await getUrgencySettings();
    const result: UrgencyActionResult = { errors: [] };

    if (!isOooActive(settings)) return result;

    const threadKey = email.threadId ?? email.id;
    if (await wasOooSent(threadKey)) return result;

    const ooo = await sendOooReply(email, settings.oooMessage);
    if (ooo.sent) {
        await markOooSent(threadKey);
        result.oooSent = true;
        result.oooSimulated = ooo.simulated;
    } else if (ooo.error) {
        result.errors.push(ooo.error);
    }

    return result;
}

export async function runSmsForEmail(
    email: EmailItem,
    analysis?: EmailAnalysis,
): Promise<UrgencyActionResult> {
    const settings = await getUrgencySettings();
    const result: UrgencyActionResult = { errors: [] };

    if (!isOooActive(settings)) return result;
    if (!settings.smsEnabled || !settings.smsOnP1) return result;
    if (!emailQualifiesForSms(email, analysis)) return result;
    if (await wasSmsSent(email.id)) return result;
    if (!settings.smsPhone.trim()) {
        result.errors.push('Add your mobile number in SMS settings.');
        return result;
    }

    if (!isSmsConfigured()) {
        result.errors.push('Twilio not configured — restart the app after adding TWILIO_* to .env');
        return result;
    }

    const summary =
        analysis?.summaryHinglish ??
        (subjectHasP1Escalation(email.subject)
            ? 'P1 subject signal detected while you are away.'
            : 'Urgent message detected.');

    const sms = analysis
        ? await sendUrgentSms(settings.smsPhone, email, analysis)
        : await sendUrgentSmsRaw(settings.smsPhone, email, summary);

    if (sms.sent) {
        await markSmsSent(email.id, Boolean(sms.simulated));
        result.smsSent = true;
        result.smsSimulated = sms.simulated;
    } else if (sms.error) {
        result.errors.push(sms.error);
    }

    return result;
}

function mergeUrgency(...parts: UrgencyActionResult[]): UrgencyActionResult {
    const merged: UrgencyActionResult = { errors: [] };
    let oooCount = 0;
    let smsCount = 0;

    for (const part of parts) {
        if (part.oooSent) {
            oooCount += part.oooSentCount ?? 1;
            if (part.oooSimulated) merged.oooSimulated = true;
        }
        if (part.smsSent) {
            smsCount += part.smsSentCount ?? 1;
            if (part.smsSimulated) merged.smsSimulated = true;
        }
        merged.errors.push(...part.errors);
    }

    if (oooCount > 0) {
        merged.oooSent = true;
        merged.oooSentCount = oooCount;
    }
    if (smsCount > 0) {
        merged.smsSent = true;
        merged.smsSentCount = smsCount;
    }

    return merged;
}

/** P1 SMS while out-of-office is active — read or unread, one at a time. */
export async function processBurningSmsAlerts(emails: EmailItem[]): Promise<UrgencyActionResult> {
    const settings = await getUrgencySettings();
    if (
        !isOooActive(settings) ||
        !settings.smsEnabled ||
        !settings.smsOnP1 ||
        !settings.smsPhone.trim()
    ) {
        return { errors: [] };
    }

    const targets = emails.filter((e) => emailQualifiesForSms(e, e.analysis));
    const merged: UrgencyActionResult = { errors: [] };
    let smsCount = 0;

    for (const email of targets) {
        const sms = await runSmsForEmail(email, email.analysis);
        if (sms.smsSent) smsCount += sms.smsSentCount ?? 1;
        if (sms.smsSimulated) merged.smsSimulated = true;
        merged.errors.push(...sms.errors);
    }

    if (smsCount > 0) {
        merged.smsSent = true;
        merged.smsSentCount = smsCount;
    }

    return merged;
}

async function processOooForUnread(emails: EmailItem[]): Promise<UrgencyActionResult> {
    if (!isOooActive(await getUrgencySettings())) return { errors: [] };

    const unread = emails.filter((e) => e.isUnread).slice(0, INBOX_BATCH);
    const results = await Promise.all(unread.map((email) => runOooForEmail(email)));
    return mergeUrgency(...results);
}

/** OOO on unread + P1 SMS while away. */
export async function processInboxUrgency(emails: EmailItem[]): Promise<UrgencyActionResult> {
    const ooo = await processOooForUnread(emails);
    const sms = await processBurningSmsAlerts(emails);
    return mergeUrgency(ooo, sms);
}

/** @deprecated use processInboxUrgency */
export const processInboxOoo = processInboxUrgency;

export async function runUrgencyActions(
    email: EmailItem,
    analysis: EmailAnalysis,
): Promise<UrgencyActionResult> {
    const emailWithAnalysis = { ...email, analysis };
    const ooo = await runOooForEmail(emailWithAnalysis);
    const sms = await runSmsForEmail(emailWithAnalysis, analysis);
    return mergeUrgency(ooo, sms);
}

export async function prepareDemoSmsRetries() {
    if (isSmsConfigured()) {
        await clearDemoSmsLocks();
    }
}
