import { NextRequest, NextResponse } from 'next/server';
import { deleteReminder, updateReminderStatus } from '@/lib/reminders';
import type { ReminderStatus } from '@/lib/types';

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { id } = await params;
        const body = await req.json();
        const status = body.status as ReminderStatus;
        if (!['pending', 'done', 'dismissed'].includes(status)) {
            return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
        }
        const reminder = await updateReminderStatus(id, status);
        if (!reminder) {
            return NextResponse.json({ error: 'Reminder not found' }, { status: 404 });
        }
        return NextResponse.json({ reminder });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to update reminder';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
    try {
        const { id } = await params;
        await deleteReminder(id);
        return NextResponse.json({ success: true });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to delete reminder';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
