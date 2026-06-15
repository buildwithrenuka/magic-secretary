import { db } from '@/src/server/corsair';
import type { Reminder, ReminderStatus } from './types';
import { uniqueId } from './id';

export async function ensureRemindersTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS reminders (
            id TEXT PRIMARY KEY,
            email_id TEXT,
            subject TEXT NOT NULL,
            note TEXT NOT NULL DEFAULT '',
            remind_at TIMESTAMPTZ NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'done', 'dismissed')),
            notified_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);
    await db.query(`
        CREATE INDEX IF NOT EXISTS idx_reminders_pending_at
        ON reminders (remind_at)
        WHERE status = 'pending'
    `);
}

function rowToReminder(row: Record<string, unknown>): Reminder {
    return {
        id: String(row.id),
        emailId: row.email_id ? String(row.email_id) : null,
        subject: String(row.subject),
        note: String(row.note ?? ''),
        remindAt: (row.remind_at as Date).toISOString(),
        status: row.status as ReminderStatus,
        notifiedAt: row.notified_at ? (row.notified_at as Date).toISOString() : null,
        createdAt: (row.created_at as Date).toISOString(),
    };
}

export async function listReminders(includeDone = false): Promise<Reminder[]> {
    await ensureRemindersTable();
    const result = await db.query(
        includeDone
            ? `SELECT * FROM reminders ORDER BY remind_at ASC`
            : `SELECT * FROM reminders WHERE status = 'pending' ORDER BY remind_at ASC`,
    );
    return result.rows.map(rowToReminder);
}

export async function getDueReminders(): Promise<Reminder[]> {
    await ensureRemindersTable();
    const result = await db.query(
        `SELECT * FROM reminders
         WHERE status = 'pending' AND remind_at <= NOW()
         ORDER BY remind_at ASC`,
    );
    return result.rows.map(rowToReminder);
}

export async function createReminder(input: {
    emailId?: string | null;
    subject: string;
    note?: string;
    remindAt: string;
}): Promise<Reminder> {
    await ensureRemindersTable();
    const id = uniqueId('rem-');
    const result = await db.query(
        `INSERT INTO reminders (id, email_id, subject, note, remind_at)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [id, input.emailId ?? null, input.subject, input.note ?? '', new Date(input.remindAt)],
    );
    return rowToReminder(result.rows[0]);
}

export async function updateReminderStatus(id: string, status: ReminderStatus): Promise<Reminder | null> {
    await ensureRemindersTable();
    const result = await db.query(
        `UPDATE reminders SET status = $2 WHERE id = $1 RETURNING *`,
        [id, status],
    );
    const row = result.rows[0];
    return row ? rowToReminder(row) : null;
}

export async function markRemindersNotified(ids: string[]) {
    if (!ids.length) return;
    await ensureRemindersTable();
    await db.query(
        `UPDATE reminders SET notified_at = NOW() WHERE id = ANY($1::text[])`,
        [ids],
    );
}

export async function deleteReminder(id: string) {
    await ensureRemindersTable();
    await db.query(`DELETE FROM reminders WHERE id = $1`, [id]);
}
