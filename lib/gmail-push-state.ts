import { db } from '@/src/server/corsair';
import { requireTenant } from '@/lib/tenant-context';

export async function ensureGmailPushTables() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS gmail_push_state (
            tenant_id TEXT PRIMARY KEY DEFAULT 'default',
            history_id TEXT NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);
    await db.query(`
        CREATE TABLE IF NOT EXISTS gmail_push_seen (
            message_id TEXT PRIMARY KEY,
            seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);
    await db.query(`
        ALTER TABLE gmail_push_state ADD COLUMN IF NOT EXISTS watch_renewed_at TIMESTAMPTZ
    `).catch(() => undefined);
}

export async function getStoredHistoryId(tenantId = requireTenant()): Promise<string | null> {
    await ensureGmailPushTables();
    const result = await db.query(
        `SELECT history_id FROM gmail_push_state WHERE tenant_id = $1`,
        [tenantId],
    );
    const row = result.rows[0] as { history_id?: string } | undefined;
    return row?.history_id ?? null;
}

export async function saveHistoryId(historyId: string, tenantId = requireTenant()) {
    await ensureGmailPushTables();
    await db.query(
        `INSERT INTO gmail_push_state (tenant_id, history_id, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (tenant_id) DO UPDATE SET history_id = $2, updated_at = NOW()`,
        [tenantId, historyId],
    );
}

export async function filterUnseenMessageIds(ids: string[]): Promise<string[]> {
    if (!ids.length) return [];
    await ensureGmailPushTables();
    const result = await db.query(
        `SELECT message_id FROM gmail_push_seen WHERE message_id = ANY($1::text[])`,
        [ids],
    );
    const seen = new Set(result.rows.map((r) => String((r as { message_id: string }).message_id)));
    return ids.filter((id) => !seen.has(id));
}

export async function markWatchRenewed(tenantId = requireTenant()) {
    await ensureGmailPushTables();
    await db.query(
        `UPDATE gmail_push_state SET watch_renewed_at = NOW(), updated_at = NOW() WHERE tenant_id = $1`,
        [tenantId],
    );
}

export async function markMessagesSeen(ids: string[]) {
    if (!ids.length) return;
    await ensureGmailPushTables();
    for (const id of ids) {
        await db.query(
            `INSERT INTO gmail_push_seen (message_id) VALUES ($1) ON CONFLICT DO NOTHING`,
            [id],
        );
    }
}
