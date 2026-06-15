import { db } from '@/src/server/corsair';
import type { InboxEvent } from '@/lib/inbox-events';

export async function ensureInboxNotificationTables() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS inbox_notifications (
            id BIGSERIAL PRIMARY KEY,
            payload JSONB NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);
    await db.query(`
        CREATE INDEX IF NOT EXISTS idx_inbox_notifications_created_at
        ON inbox_notifications (created_at DESC)
    `);
}

export async function insertInboxNotification(event: InboxEvent): Promise<number> {
    await ensureInboxNotificationTables();
    const result = await db.query(
        `INSERT INTO inbox_notifications (payload) VALUES ($1::jsonb) RETURNING id`,
        [JSON.stringify(event)],
    );
    return Number((result.rows[0] as { id: number }).id);
}

export async function getInboxNotificationsSince(since: Date) {
    await ensureInboxNotificationTables();
    const result = await db.query(
        `SELECT id, payload, created_at FROM inbox_notifications
         WHERE created_at > $1
         ORDER BY created_at ASC
         LIMIT 50`,
        [since],
    );
    return result.rows.map((row) => {
        const r = row as { id: number; payload: InboxEvent; created_at: Date };
        return {
            id: r.id,
            payload: r.payload,
            createdAt: r.created_at,
        };
    });
}
