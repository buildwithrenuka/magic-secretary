import { createHmac, timingSafeEqual } from 'crypto';

function verifyHexSignature(actual: string, expected: string): boolean {
    if (actual.length !== expected.length) return false;
    return timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(expected, 'hex'));
}

export type RazorpayMode = 'live' | 'test' | 'unknown';

export function getRazorpayMode(): RazorpayMode {
    const keyId = process.env.RAZORPAY_KEY_ID ?? '';
    if (keyId.startsWith('rzp_live_')) return 'live';
    if (keyId.startsWith('rzp_test_')) return 'test';
    return 'unknown';
}

function buildRazorpayAuthHeader(): string {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
        throw new Error(
            'Razorpay is not configured. Add your live API keys from Razorpay Dashboard → Settings → API Keys (Key ID starts with rzp_live_).',
        );
    }
    return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
}

export async function createRazorpayOrder(options: {
    amount: number;
    currency: string;
    receipt: string;
    notes: Record<string, string>;
}) {
    const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
            Authorization: buildRazorpayAuthHeader(),
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            amount: options.amount,
            currency: options.currency,
            receipt: options.receipt,
            notes: options.notes,
        }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Razorpay order creation failed: ${errorText || response.statusText}`);
    }

    return (await response.json()) as {
        id: string;
        amount: number;
        currency: string;
        status: string;
    };
}

export async function verifyRazorpayPayment(
    payment: { orderId: string; paymentId: string; signature: string },
    expected: { amount: number; currency: string },
) {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
        throw new Error('Razorpay is not configured.');
    }

    const expectedSignature = createHmac('sha256', keySecret)
        .update(`${payment.orderId}|${payment.paymentId}`)
        .digest('hex');

    if (!verifyHexSignature(payment.signature, expectedSignature)) {
        throw new Error('Payment verification failed.');
    }

    const response = await fetch(`https://api.razorpay.com/v1/payments/${payment.paymentId}`, {
        headers: { Authorization: buildRazorpayAuthHeader() },
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Unable to verify Razorpay payment: ${errorText || response.statusText}`);
    }

    const details = (await response.json()) as {
        id: string;
        order_id: string;
        amount: number;
        currency: string;
        status: string;
        email?: string;
    };

    if (details.order_id !== payment.orderId) {
        throw new Error('Payment order mismatch.');
    }

    if (details.amount !== expected.amount || details.currency.toUpperCase() !== expected.currency.toUpperCase()) {
        throw new Error('Payment amount mismatch.');
    }

    if (!['authorized', 'captured'].includes(details.status)) {
        throw new Error('Payment has not been completed.');
    }

    return details;
}

export function getRazorpayKeyId() {
    return process.env.RAZORPAY_KEY_ID ?? '';
}
