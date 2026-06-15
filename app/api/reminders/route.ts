import { NextRequest, NextResponse } from 'next/server';
import { createReminder, getDueReminders, listReminders } from '@/lib/reminders';

export async function GET(req: NextRequest) {
    try {
        const dueOnly = req.nextUrl.searchParams.get('due') === '1';
        if (dueOnly) {
            const due = await getDueReminders();
            return NextResponse.json({ due });
        }
        const reminders = await listReminders(false);
        const due = await getDueReminders();
        return NextResponse.json({ reminders, due });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load reminders';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { emailId, subject, note, remindAt } = body;
        if (!subject || !remindAt) {
            return NextResponse.json({ error: 'subject and remindAt are required' }, { status: 400 });
        }
        const remindDate = new Date(remindAt);
        if (Number.isNaN(remindDate.getTime())) {
            return NextResponse.json({ error: 'Invalid remindAt' }, { status: 400 });
        }
        if (remindDate.getTime() <= Date.now()) {
            return NextResponse.json({ error: 'Choose a time in the future' }, { status: 400 });
        }
        const reminder = await createReminder({
            emailId: emailId ?? null,
            subject,
            note,
            remindAt: remindDate.toISOString(),
        });
        return NextResponse.json({ reminder });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to create reminder';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
