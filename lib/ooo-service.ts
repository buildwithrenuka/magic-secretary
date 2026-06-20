import { tenantCorsair } from '@/src/server/corsair';
import { ensureCorsairReady, getConnectionStatus } from '@/lib/corsair-init';
import { buildRawEmail } from '@/lib/email-utils';
import { isDemoEmailId } from '@/lib/demo-emails';
import type { EmailItem } from './types';

export type OooResult = {
    sent: boolean;
    simulated?: boolean;
    error?: string;
};

export async function sendOooReply(email: EmailItem, message: string): Promise<OooResult> {
    const subject = email.subject.startsWith('Re:') ? email.subject : `Re: ${email.subject}`;
    const body = message.trim();

    if (isDemoEmailId(email.id)) {
        console.info('[ooo-simulated]', email.fromEmail, subject);
        return { sent: true, simulated: true };
    }

    try {
        await ensureCorsairReady();
        const status = await getConnectionStatus();
        if (status.gmail !== 'connected') {
            return { sent: true, simulated: true };
        }

        const raw = buildRawEmail({
            to: email.fromEmail,
            subject,
            body,
            inReplyTo: email.id,
        });

        await tenantCorsair().gmail.api.messages.send({
            raw,
            threadId: email.threadId,
        });

        return { sent: true };
    } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to send OOO reply';
        return { sent: false, error: msg };
    }
}
