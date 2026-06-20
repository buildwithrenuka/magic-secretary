import { db } from '@/src/server/corsair';
import type { EmailAnalysis, Priority } from './types';

// The schema is created once per isolate, not on every query. Without this memo each
// getCachedAnalysis/saveAnalysis fired an extra CREATE TABLE round-trip, which dominated
// inbox-load latency once connections stopped being globally pooled.
let analysisTableReady: Promise<void> | null = null;

export function ensureAnalysisTable(): Promise<void> {
    if (!analysisTableReady) {
        analysisTableReady = db
            .query(`
        CREATE TABLE IF NOT EXISTS email_analysis (
            message_id TEXT PRIMARY KEY,
            priority TEXT NOT NULL CHECK (priority IN ('P1', 'P2', 'P3')),
            summary_hinglish TEXT NOT NULL DEFAULT '',
            recommended_action TEXT NOT NULL DEFAULT '',
            draft_reply TEXT NOT NULL DEFAULT '',
            calendar_title TEXT,
            calendar_attendee TEXT,
            calendar_start TIMESTAMPTZ,
            calendar_end TIMESTAMPTZ,
            calendar_description TEXT,
            analyzed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `)
            .then(() => undefined)
            .catch((err) => {
                analysisTableReady = null;
                throw err;
            });
    }
    return analysisTableReady;
}

function rowToAnalysis(row: Record<string, unknown>): EmailAnalysis {
    return {
        messageId: row.message_id as string,
        priority: row.priority as Priority,
        summaryHinglish: row.summary_hinglish as string,
        recommendedAction: row.recommended_action as string,
        draftReply: row.draft_reply as string,
        calendarSuggestion: row.calendar_title
            ? {
                  title: row.calendar_title as string,
                  attendee: (row.calendar_attendee as string) ?? '',
                  start: (row.calendar_start as Date | undefined)?.toISOString() ?? '',
                  end: (row.calendar_end as Date | undefined)?.toISOString() ?? '',
                  description: (row.calendar_description as string) ?? '',
              }
            : null,
    };
}

export async function getCachedAnalysis(messageId: string): Promise<EmailAnalysis | null> {
    await ensureAnalysisTable();
    const result = await db.query(
        `SELECT * FROM email_analysis WHERE message_id = $1`,
        [messageId],
    );
    const row = result.rows[0];
    if (!row) return null;
    return rowToAnalysis(row);
}

// Batch variant: one DB round-trip for many message ids instead of N. Critical on the
// Cloudflare Free plan, where each query counts toward the 50-subrequest-per-invocation
// limit that was causing the inbox to fail to load.
export async function getCachedAnalyses(messageIds: string[]): Promise<Map<string, EmailAnalysis>> {
    const map = new Map<string, EmailAnalysis>();
    if (!messageIds.length) return map;
    await ensureAnalysisTable();
    const result = await db.query(
        `SELECT * FROM email_analysis WHERE message_id = ANY($1)`,
        [messageIds],
    );
    for (const row of result.rows) {
        map.set(row.message_id, rowToAnalysis(row));
    }
    return map;
}

export async function saveAnalysis(analysis: EmailAnalysis) {
    await ensureAnalysisTable();
    const cal = analysis.calendarSuggestion;
    await db.query(
        `INSERT INTO email_analysis (
            message_id, priority, summary_hinglish, recommended_action, draft_reply,
            calendar_title, calendar_attendee, calendar_start, calendar_end, calendar_description
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        ON CONFLICT (message_id) DO UPDATE SET
            priority = EXCLUDED.priority,
            summary_hinglish = EXCLUDED.summary_hinglish,
            recommended_action = EXCLUDED.recommended_action,
            draft_reply = EXCLUDED.draft_reply,
            calendar_title = EXCLUDED.calendar_title,
            calendar_attendee = EXCLUDED.calendar_attendee,
            calendar_start = EXCLUDED.calendar_start,
            calendar_end = EXCLUDED.calendar_end,
            calendar_description = EXCLUDED.calendar_description,
            analyzed_at = NOW()`,
        [
            analysis.messageId,
            analysis.priority,
            analysis.summaryHinglish,
            analysis.recommendedAction,
            analysis.draftReply,
            cal?.title ?? null,
            cal?.attendee ?? null,
            cal?.start ? new Date(cal.start) : null,
            cal?.end ? new Date(cal.end) : null,
            cal?.description ?? null,
        ],
    );
}

export async function updateDraftReply(messageId: string, draftReply: string) {
    await ensureAnalysisTable();
    await db.query(
        `UPDATE email_analysis SET draft_reply = $2, analyzed_at = NOW() WHERE message_id = $1`,
        [messageId, draftReply],
    );
}

export async function getPriorityCounts(): Promise<{ p1: number; p2: number; p3: number }> {
    await ensureAnalysisTable();
    const result = await db.query(`
        SELECT priority, COUNT(*)::int AS count
        FROM email_analysis
        GROUP BY priority
    `);
    const counts = { p1: 0, p2: 0, p3: 0 };
    for (const row of result.rows) {
        if (row.priority === 'P1') counts.p1 = row.count;
        if (row.priority === 'P2') counts.p2 = row.count;
        if (row.priority === 'P3') counts.p3 = row.count;
    }
    return counts;
}
