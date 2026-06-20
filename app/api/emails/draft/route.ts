import { NextRequest, NextResponse } from 'next/server';
import { corsair } from '@/src/server/corsair';
import { buildRawEmail } from '@/lib/email-utils';
import { fetchEmailById } from '@/lib/gmail-service';
import { updateDraftReply } from '@/lib/db';

export async function POST(req: NextRequest) {
    const body = await req.json();
    const { messageId, draft, send } = body as {
        messageId: string;
        draft: string;
        send?: boolean;
    };

    if (!messageId || !draft) {
        return NextResponse.json({ error: 'messageId and draft required' }, { status: 400 });
    }

    await updateDraftReply(messageId, draft);

    if (!send) {
        return NextResponse.json({ success: true, sent: false });
    }

    const email = await fetchEmailById(messageId);
    if (!email) {
        return NextResponse.json({ error: 'Email not found' }, { status: 404 });
    }

    const raw = buildRawEmail({
        to: email.fromEmail,
        subject: email.subject.startsWith('Re:') ? email.subject : `Re: ${email.subject}`,
        body: draft,
        inReplyTo: messageId,
    });

    await corsair.gmail.api.messages.send({ raw, threadId: email.threadId });

    await corsair.gmail.api.messages.modify({
        id: messageId,
        removeLabelIds: ['UNREAD'],
    });

    return NextResponse.json({ success: true, sent: true });
}
