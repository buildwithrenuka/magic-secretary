import { NextRequest, NextResponse } from 'next/server';
import { createRazorpayOrder, getRazorpayKeyId } from '@/lib/razorpay';
import { getPlan, type PlanId } from '@/lib/plans';
import { uniqueId } from '@/lib/id';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { planId, email, name } = body as {
            planId: PlanId;
            email?: string;
            name?: string;
        };

        if (!planId || planId === 'starter') {
            return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
        }

        const plan = getPlan(planId);
        if (plan.amount <= 0) {
            return NextResponse.json({ error: 'Plan is free' }, { status: 400 });
        }

        const order = await createRazorpayOrder({
            amount: plan.amount,
            currency: plan.currency,
            receipt: `ms_${uniqueId('')}`,
            notes: {
                billingType: 'magic_secretary_plan',
                planId: plan.id,
                email: email ?? '',
            },
        });

        return NextResponse.json({
            keyId: getRazorpayKeyId(),
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            planId: plan.id,
            planName: plan.name,
            description: `Magic Secretary ${plan.name} plan`,
            prefill: {
                name: name ?? null,
                email: email ?? null,
            },
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Order creation failed';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
