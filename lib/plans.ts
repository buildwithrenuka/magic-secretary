import { copy } from './copy';

export const PLANS = {
    starter: {
        id: 'starter',
        name: copy.plans.essential.name,
        priceLabel: 'Free',
        period: '',
        amount: 0,
        currency: 'INR',
        description: copy.plans.essential.description,
        features: [...copy.plans.essential.features],
        accent: '#60a5fa',
        popular: false,
    },
    pro: {
        id: 'pro',
        name: copy.plans.professional.name,
        priceLabel: '₹499',
        period: '/month',
        amount: 49900,
        currency: 'INR',
        description: copy.plans.professional.description,
        features: [...copy.plans.professional.features],
        accent: '#3b82f6',
        popular: true,
    },
    team: {
        id: 'team',
        name: copy.plans.collective.name,
        priceLabel: '₹1,999',
        period: '/month',
        amount: 199900,
        currency: 'INR',
        description: copy.plans.collective.description,
        features: [...copy.plans.collective.features],
        accent: '#2563eb',
        popular: false,
    },
} as const;

export type PlanId = keyof typeof PLANS;

export function getPlan(planId: PlanId) {
    return PLANS[planId];
}
