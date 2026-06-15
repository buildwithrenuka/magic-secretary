import { db } from '@/src/server/corsair';
import { uniqueId } from './id';
import type { PlanId } from './plans';

export async function ensureSubscriptionsTable() {
    await db.query(`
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
        )
    `);
    await db.query(`
        CREATE INDEX IF NOT EXISTS idx_subscriptions_email ON subscriptions(email)
    `);
}

export async function saveSubscription(params: {
    email: string;
    planId: PlanId;
    paymentId: string;
    orderId: string;
    amount: number;
    currency: string;
}) {
    await ensureSubscriptionsTable();
    const id = uniqueId('sub-');
    await db.query(
        `INSERT INTO subscriptions (id, email, plan_id, payment_id, order_id, amount, currency, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')`,
        [id, params.email, params.planId, params.paymentId, params.orderId, params.amount, params.currency],
    );
    return id;
}

export async function getActiveSubscription(email: string) {
    await ensureSubscriptionsTable();
    const result = await db.query(
        `SELECT * FROM subscriptions WHERE email = $1 AND status = 'active' ORDER BY created_at DESC LIMIT 1`,
        [email],
    );
    return result.rows[0] ?? null;
}
