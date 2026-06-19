import { db } from '@/src/server/corsair';
import { requireTenant } from '@/lib/tenant-context';

export type UrgencySettings = {
    oooEnabled: boolean;
    oooMessage: string;
    oooUntil: string | null;
    smsEnabled: boolean;
    smsPhone: string;
    smsOnP1: boolean;
};

const DEFAULT_OOO = `Thank you for your email. I am currently out of the office with limited access to email.

For routine matters, I will respond when I return.

For urgent issues — patient safety, production outages, or time-sensitive escalations — please put P1 in the subject line (for example: "P1: Critical lab result"). Our system will alert me immediately.

Thank you,
[Your name]`;

const DEFAULTS: UrgencySettings = {
    oooEnabled: false,
    oooMessage: DEFAULT_OOO,
    oooUntil: null,
    smsEnabled: false,
    smsPhone: '',
    smsOnP1: true,
};

// Memoized per isolate: these four DDL statements + the seed row ran on every single
// urgency lookup (getUrgencySettings, wasOooSent, wasSmsSent…), which an inbox load calls
// many times — dozens of redundant round-trips. Create once, then reuse.
let urgencyTablesReady: Promise<void> | null = null;

async function createUrgencyTables(): Promise<void> {
    await db.query(`
        CREATE TABLE IF NOT EXISTS urgency_settings (
            id TEXT PRIMARY KEY DEFAULT 'default',
            ooo_enabled BOOLEAN NOT NULL DEFAULT FALSE,
            ooo_message TEXT NOT NULL DEFAULT '',
            ooo_until TIMESTAMPTZ,
            sms_enabled BOOLEAN NOT NULL DEFAULT FALSE,
            sms_phone TEXT NOT NULL DEFAULT '',
            sms_on_p1 BOOLEAN NOT NULL DEFAULT TRUE,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);
    await db.query(`
        CREATE TABLE IF NOT EXISTS ooo_sent_threads (
            thread_key TEXT PRIMARY KEY,
            sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);
    await db.query(`
        CREATE TABLE IF NOT EXISTS sms_alerts (
            message_id TEXT PRIMARY KEY,
            simulated BOOLEAN NOT NULL DEFAULT FALSE,
            sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);
    await db.query(`
        ALTER TABLE sms_alerts ADD COLUMN IF NOT EXISTS simulated BOOLEAN NOT NULL DEFAULT FALSE
    `).catch(() => undefined);
    // Per-tenant settings rows are created lazily on first save (keyed by the session
    // tenant id), so there is no shared 'default' row to seed.
}

export function ensureUrgencyTables(): Promise<void> {
    if (!urgencyTablesReady) {
        urgencyTablesReady = createUrgencyTables().catch((err) => {
            urgencyTablesReady = null;
            throw err;
        });
    }
    return urgencyTablesReady;
}

function rowToSettings(row: Record<string, unknown>): UrgencySettings {
    return {
        oooEnabled: Boolean(row.ooo_enabled),
        oooMessage: String(row.ooo_message || DEFAULT_OOO),
        oooUntil: row.ooo_until ? (row.ooo_until as Date).toISOString() : null,
        smsEnabled: Boolean(row.sms_enabled),
        smsPhone: String(row.sms_phone ?? ''),
        smsOnP1: row.sms_on_p1 !== false,
    };
}

export async function getUrgencySettings(): Promise<UrgencySettings> {
    await ensureUrgencyTables();
    const result = await db.query(`SELECT * FROM urgency_settings WHERE id = $1`, [requireTenant()]);
    if (!result.rows[0]) return { ...DEFAULTS };
    return rowToSettings(result.rows[0]);
}

export async function saveUrgencySettings(patch: Partial<UrgencySettings>): Promise<UrgencySettings> {
    const tenantId = requireTenant();
    await ensureUrgencyTables();
    const current = await getUrgencySettings();
    const next: UrgencySettings = {
        oooEnabled: patch.oooEnabled ?? current.oooEnabled,
        oooMessage: patch.oooMessage ?? current.oooMessage,
        oooUntil: patch.oooUntil !== undefined ? patch.oooUntil : current.oooUntil,
        smsEnabled: patch.smsEnabled ?? current.smsEnabled,
        smsPhone: patch.smsPhone ?? current.smsPhone,
        smsOnP1: patch.smsOnP1 ?? current.smsOnP1,
    };
    await db.query(
        `INSERT INTO urgency_settings
            (id, ooo_enabled, ooo_message, ooo_until, sms_enabled, sms_phone, sms_on_p1, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
         ON CONFLICT (id) DO UPDATE SET
            ooo_enabled = EXCLUDED.ooo_enabled,
            ooo_message = EXCLUDED.ooo_message,
            ooo_until = EXCLUDED.ooo_until,
            sms_enabled = EXCLUDED.sms_enabled,
            sms_phone = EXCLUDED.sms_phone,
            sms_on_p1 = EXCLUDED.sms_on_p1,
            updated_at = NOW()`,
        [
            tenantId,
            next.oooEnabled,
            next.oooMessage,
            next.oooUntil ? new Date(next.oooUntil) : null,
            next.smsEnabled,
            next.smsPhone,
            next.smsOnP1,
        ],
    );
    return next;
}

export function isOooActive(settings: UrgencySettings): boolean {
    if (!settings.oooEnabled) return false;
    if (!settings.oooUntil) return true;
    return new Date(settings.oooUntil).getTime() > Date.now();
}

export type AwayModeStatus = 'off' | 'ooo_only' | 'needs_phone' | 'active';

/** True when the away-mode switch should appear on (OOO + SMS armed). */
export function isAwayModeToggleOn(settings: UrgencySettings): boolean {
    return settings.oooEnabled && settings.smsEnabled;
}

export function getAwayModeStatus(
    settings: UrgencySettings,
    smsConfigured: boolean,
): AwayModeStatus {
    if (!isOooActive(settings)) return 'off';
    if (!settings.smsEnabled || !settings.smsOnP1) return 'ooo_only';
    if (!settings.smsPhone.trim()) return 'needs_phone';
    if (!smsConfigured) return 'active';
    return 'active';
}

export function defaultAwayReturnDate(): string {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    d.setHours(9, 0, 0, 0);
    return d.toISOString();
}

export function patchFromAwayMode(on: boolean, current: UrgencySettings): Partial<UrgencySettings> {
    if (on) {
        // Reuse the existing return date only if it is still in the future. A stale,
        // already-expired oooUntil would make away mode inactive the instant it is
        // switched on (isOooActive => false), so refresh it to a fresh window instead.
        const futureUntil =
            current.oooUntil && new Date(current.oooUntil).getTime() > Date.now()
                ? current.oooUntil
                : defaultAwayReturnDate();
        return {
            oooEnabled: true,
            smsEnabled: true,
            smsOnP1: true,
            oooUntil: futureUntil,
        };
    }
    return {
        oooEnabled: false,
        smsEnabled: false,
    };
}

export async function wasOooSent(threadKey: string): Promise<boolean> {
    await ensureUrgencyTables();
    const result = await db.query(`SELECT 1 FROM ooo_sent_threads WHERE thread_key = $1`, [threadKey]);
    return result.rows.length > 0;
}

export async function markOooSent(threadKey: string) {
    await ensureUrgencyTables();
    await db.query(
        `INSERT INTO ooo_sent_threads (thread_key) VALUES ($1) ON CONFLICT DO NOTHING`,
        [threadKey],
    );
}

export async function wasSmsSent(messageId: string): Promise<boolean> {
    await ensureUrgencyTables();
    const result = await db.query(
        `SELECT 1 FROM sms_alerts WHERE message_id = $1 AND simulated = FALSE`,
        [messageId],
    );
    return result.rows.length > 0;
}

export async function markSmsSent(messageId: string, simulated = false) {
    await ensureUrgencyTables();
    if (simulated) return;
    await db.query(
        `INSERT INTO sms_alerts (message_id, simulated) VALUES ($1, FALSE)
         ON CONFLICT (message_id) DO UPDATE SET simulated = FALSE, sent_at = NOW()`,
        [messageId],
    );
}

/** Demo inbox can retry SMS after Twilio is wired — old simulated runs blocked real texts. */
export async function clearDemoSmsLocks() {
    await ensureUrgencyTables();
    await db.query(`DELETE FROM sms_alerts WHERE message_id LIKE 'demo-%'`);
}
