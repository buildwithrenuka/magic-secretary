import { db } from '@/src/server/corsair';

export type UsageEventName =
    | 'page_view'
    | 'landing_visit'
    | 'demo_open'
    | 'gmail_connected'
    | 'calendar_connected'
    | 'subscription_purchased'
    | 'away_mode_on'
    | 'away_mode_off'
    | 'email_analyzed'
    | 'checkout_started';

export type TrackUsageParams = {
    event: UsageEventName | string;
    visitorId?: string | null;
    path?: string | null;
    meta?: Record<string, unknown>;
    durationMs?: number | null;
};

let analyticsTablesReady: Promise<void> | null = null;

async function createAnalyticsTableOnly() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS app_usage_events (
            id BIGSERIAL PRIMARY KEY,
            visitor_id TEXT,
            event TEXT NOT NULL,
            path TEXT,
            meta JSONB NOT NULL DEFAULT '{}'::jsonb,
            duration_ms INTEGER,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);
}

async function createAnalyticsIndexes() {
    await db.query(`
        CREATE INDEX IF NOT EXISTS idx_app_usage_events_created_at
        ON app_usage_events (created_at DESC)
    `);
    await db.query(`
        CREATE INDEX IF NOT EXISTS idx_app_usage_events_event
        ON app_usage_events (event)
    `);
    await db.query(`
        CREATE INDEX IF NOT EXISTS idx_app_usage_events_visitor_id
        ON app_usage_events (visitor_id)
    `);
}

/** Full DDL for admin reads — indexes matter for dashboards. */
export async function ensureAnalyticsTables() {
    if (!analyticsTablesReady) {
        analyticsTablesReady = (async () => {
            await createAnalyticsTableOnly();
            await createAnalyticsIndexes();
        })().catch((err) => {
            analyticsTablesReady = null;
            throw err;
        });
    }
    return analyticsTablesReady;
}

/** Lightweight path for high-frequency page-view tracking. */
async function ensureAnalyticsTableForTrack() {
    await createAnalyticsTableOnly();
}

export async function trackUsageEvent(params: TrackUsageParams) {
    await ensureAnalyticsTableForTrack();
    await db.query(
        `INSERT INTO app_usage_events (visitor_id, event, path, meta, duration_ms)
         VALUES ($1, $2, $3, $4::jsonb, $5)`,
        [
            params.visitorId ?? null,
            params.event,
            params.path ?? null,
            JSON.stringify(params.meta ?? {}),
            params.durationMs ?? null,
        ],
    );
}

export type DailyUsagePoint = {
    day: string;
    pageViews: number;
    uniqueVisitors: number;
};

export type RecentUsageEvent = {
    id: number;
    event: string;
    path: string | null;
    visitorId: string | null;
    meta: Record<string, unknown>;
    createdAt: string;
};

export type AdminStats = {
    generatedAt: string;
    dbError?: string;
    visitors: {
        total: number;
        today: number;
        last7Days: number;
        last30Days: number;
    };
    engagement: {
        pageViewsToday: number;
        pageViewsLast7Days: number;
        demoOpens: number;
        gmailConnections: number;
        calendarConnections: number;
        activeSubscriptions: number;
        payingUsers: number;
    };
    product: {
        emailsAnalyzed: number;
        oooRepliesSent: number;
        smsAlertsSent: number;
        gmailPushProcessed: number;
        awayModeActivations: number;
    };
    performance: {
        avgPageLoadMs: number | null;
        p95PageLoadMs: number | null;
        eventsLastHour: number;
    };
    daily: DailyUsagePoint[];
    recentEvents: RecentUsageEvent[];
};

function toNumber(value: unknown): number {
    if (value == null) return 0;
    return Number(value) || 0;
}

function toIso(value: unknown): string {
    if (value instanceof Date) return value.toISOString();
    if (typeof value === 'string') return new Date(value).toISOString();
    return new Date().toISOString();
}

async function safeCount(sql: string): Promise<number> {
    try {
        const result = await db.query(sql);
        return toNumber((result.rows[0] as { count?: unknown } | undefined)?.count);
    } catch {
        return 0;
    }
}

export function emptyAdminStats(dbError?: string): AdminStats {
    return {
        generatedAt: new Date().toISOString(),
        dbError,
        visitors: { total: 0, today: 0, last7Days: 0, last30Days: 0 },
        engagement: {
            pageViewsToday: 0,
            pageViewsLast7Days: 0,
            demoOpens: 0,
            gmailConnections: 0,
            calendarConnections: 0,
            activeSubscriptions: 0,
            payingUsers: 0,
        },
        product: {
            emailsAnalyzed: 0,
            oooRepliesSent: 0,
            smsAlertsSent: 0,
            gmailPushProcessed: 0,
            awayModeActivations: 0,
        },
        performance: { avgPageLoadMs: null, p95PageLoadMs: null, eventsLastHour: 0 },
        daily: [],
        recentEvents: [],
    };
}

export async function getAdminStats(): Promise<AdminStats> {
    await ensureAnalyticsTables();

    const usageResult = await db.query(`
        SELECT
            COUNT(DISTINCT visitor_id) FILTER (WHERE visitor_id IS NOT NULL) AS visitors_total,
            COUNT(DISTINCT visitor_id) FILTER (
                WHERE visitor_id IS NOT NULL AND created_at >= date_trunc('day', NOW())
            ) AS visitors_today,
            COUNT(DISTINCT visitor_id) FILTER (
                WHERE visitor_id IS NOT NULL AND created_at >= NOW() - INTERVAL '7 days'
            ) AS visitors_7d,
            COUNT(DISTINCT visitor_id) FILTER (
                WHERE visitor_id IS NOT NULL AND created_at >= NOW() - INTERVAL '30 days'
            ) AS visitors_30d,
            COUNT(*) FILTER (
                WHERE event = 'page_view' AND created_at >= date_trunc('day', NOW())
            ) AS page_views_today,
            COUNT(*) FILTER (
                WHERE event = 'page_view' AND created_at >= NOW() - INTERVAL '7 days'
            ) AS page_views_7d,
            COUNT(*) FILTER (WHERE event = 'demo_open') AS demo_opens,
            COUNT(*) FILTER (WHERE event = 'away_mode_on') AS away_mode_on,
            COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '1 hour') AS events_last_hour,
            ROUND(AVG(duration_ms) FILTER (
                WHERE event = 'page_view'
                  AND duration_ms IS NOT NULL
                  AND created_at >= NOW() - INTERVAL '7 days'
            ))::int AS avg_load
        FROM app_usage_events
    `);

    const usage = usageResult.rows[0] as Record<string, unknown>;

    let p95Load: number | null = null;
    try {
        const p95Result = await db.query(`
            SELECT PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY duration_ms)::int AS p95
            FROM app_usage_events
            WHERE event = 'page_view'
              AND duration_ms IS NOT NULL
              AND created_at >= NOW() - INTERVAL '7 days'
        `);
        const raw = (p95Result.rows[0] as { p95?: number | null } | undefined)?.p95;
        p95Load = raw == null ? null : Number(raw);
    } catch {
        p95Load = null;
    }

    const [dailyRows, recentRows] = await Promise.all([
        db.query(`
            SELECT
                date_trunc('day', created_at)::date AS day,
                COUNT(*) FILTER (WHERE event = 'page_view') AS page_views,
                COUNT(DISTINCT visitor_id) FILTER (WHERE visitor_id IS NOT NULL) AS unique_visitors
            FROM app_usage_events
            WHERE created_at >= NOW() - INTERVAL '14 days'
            GROUP BY 1
            ORDER BY 1 ASC
        `),
        db.query(`
            SELECT id, event, path, visitor_id, meta, created_at
            FROM app_usage_events
            ORDER BY created_at DESC
            LIMIT 25
        `),
    ]);

    const [
        gmailConnections,
        calendarConnections,
        activeSubscriptions,
        payingUsers,
        emailsAnalyzed,
        oooRepliesSent,
        smsAlertsSent,
        gmailPushProcessed,
    ] = await Promise.all([
        safeCount(`SELECT COUNT(*) AS count FROM corsair_accounts WHERE integration_id = 'gmail'`),
        safeCount(`SELECT COUNT(*) AS count FROM corsair_accounts WHERE integration_id = 'googlecalendar'`),
        safeCount(`SELECT COUNT(*) AS count FROM subscriptions WHERE status = 'active'`),
        safeCount(`SELECT COUNT(DISTINCT email) AS count FROM subscriptions WHERE status = 'active'`),
        safeCount(`SELECT COUNT(*) AS count FROM email_analysis`),
        safeCount(`SELECT COUNT(*) AS count FROM ooo_sent_threads`),
        safeCount(`SELECT COUNT(*) AS count FROM sms_alerts WHERE simulated = FALSE`),
        safeCount(`SELECT COUNT(*) AS count FROM gmail_push_seen`),
    ]);

    return {
        generatedAt: new Date().toISOString(),
        visitors: {
            total: toNumber(usage.visitors_total),
            today: toNumber(usage.visitors_today),
            last7Days: toNumber(usage.visitors_7d),
            last30Days: toNumber(usage.visitors_30d),
        },
        engagement: {
            pageViewsToday: toNumber(usage.page_views_today),
            pageViewsLast7Days: toNumber(usage.page_views_7d),
            demoOpens: toNumber(usage.demo_opens),
            gmailConnections,
            calendarConnections,
            activeSubscriptions,
            payingUsers,
        },
        product: {
            emailsAnalyzed,
            oooRepliesSent,
            smsAlertsSent,
            gmailPushProcessed,
            awayModeActivations: toNumber(usage.away_mode_on),
        },
        performance: {
            avgPageLoadMs: usage.avg_load == null ? null : Number(usage.avg_load),
            p95PageLoadMs: p95Load,
            eventsLastHour: toNumber(usage.events_last_hour),
        },
        daily: (dailyRows.rows as { day: Date | string; page_views: unknown; unique_visitors: unknown }[]).map(
            (row) => ({
                day: toIso(row.day).slice(0, 10),
                pageViews: toNumber(row.page_views),
                uniqueVisitors: toNumber(row.unique_visitors),
            }),
        ),
        recentEvents: (recentRows.rows as {
            id: number;
            event: string;
            path: string | null;
            visitor_id: string | null;
            meta: Record<string, unknown>;
            created_at: Date | string;
        }[]).map((row) => ({
            id: row.id,
            event: row.event,
            path: row.path,
            visitorId: row.visitor_id,
            meta: row.meta ?? {},
            createdAt: toIso(row.created_at),
        })),
    };
}
