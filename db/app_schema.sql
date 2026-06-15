-- App-specific tables for Magic Secretary email analysis cache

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
);

CREATE INDEX IF NOT EXISTS idx_email_analysis_priority ON email_analysis(priority);

CREATE TABLE IF NOT EXISTS subscriptions (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    plan_id TEXT NOT NULL,
    payment_id TEXT,
    order_id TEXT,
    amount INTEGER,
    currency TEXT DEFAULT 'INR',
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_email ON subscriptions(email);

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
);

CREATE INDEX IF NOT EXISTS idx_reminders_pending_at ON reminders (remind_at) WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS urgency_settings (
    id TEXT PRIMARY KEY DEFAULT 'default',
    ooo_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    ooo_message TEXT NOT NULL DEFAULT '',
    ooo_until TIMESTAMPTZ,
    sms_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    sms_phone TEXT NOT NULL DEFAULT '',
    sms_on_p1 BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ooo_sent_threads (
    thread_key TEXT PRIMARY KEY,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sms_alerts (
    message_id TEXT PRIMARY KEY,
    simulated BOOLEAN NOT NULL DEFAULT FALSE,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_ai_settings (
    id TEXT PRIMARY KEY DEFAULT 'default',
    openai_key_enc TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gmail_push_state (
    tenant_id TEXT PRIMARY KEY DEFAULT 'default',
    history_id TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gmail_push_seen (
    message_id TEXT PRIMARY KEY,
    seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inbox_notifications (
    id BIGSERIAL PRIMARY KEY,
    payload JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inbox_notifications_created_at
    ON inbox_notifications (created_at DESC);

ALTER TABLE gmail_push_state ADD COLUMN IF NOT EXISTS watch_renewed_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS app_usage_events (
    id BIGSERIAL PRIMARY KEY,
    visitor_id TEXT,
    event TEXT NOT NULL,
    path TEXT,
    meta JSONB NOT NULL DEFAULT '{}'::jsonb,
    duration_ms INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_usage_events_created_at ON app_usage_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_app_usage_events_event ON app_usage_events (event);
CREATE INDEX IF NOT EXISTS idx_app_usage_events_visitor_id ON app_usage_events (visitor_id);
