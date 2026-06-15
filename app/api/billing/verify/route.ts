import { NextRequest, NextResponse } from 'next/server';
import { verifyRazorpayPayment } from '@/lib/razorpay';
import { trackUsageEvent } from '@/lib/analytics';
import { getPlan, type PlanId } from '@/lib/plans';
import { saveSubscription } from '@/lib/subscriptions';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { planId, payment, email } = body as {
            planId: PlanId;
            email?: string;
            payment: { orderId: string; paymentId: string; signature: string };
        };

        if (!planId || !payment?.orderId || !payment?.paymentId || !payment?.signature) {
            return NextResponse.json({ error: 'Missing payment data' }, { status: 400 });
        }

        const plan = getPlan(planId);
        const details = await verifyRazorpayPayment(payment, {
            amount: plan.amount,
            currency: plan.currency,
        });

        const subscriberEmail = email ?? details.email ?? 'unknown@user.local';

        await saveSubscription({
            email: subscriberEmail,
            planId,
            paymentId: details.id,
            orderId: details.order_id,
            amount: details.amount,
            currency: details.currency,
        });

        await trackUsageEvent({
            event: 'subscription_purchased',
            path: '/api/billing/verify',
            meta: { planId, email: subscriberEmail },
        }).catch(() => undefined);

        return NextResponse.json({
            verified: true,
            planId: plan.id,
            planName: plan.name,
            paymentId: details.id,
            orderId: details.order_id,
            redirectTo: '/api/connect/gmail?paid=1',
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Verification failed';
        return NextResponse.json({ error: message }, { status: 400 });
    }
}
