import type { Metadata } from 'next';
import { copy } from '@/lib/copy';
import { FounderLandingPage } from '@/components/landing/FounderLandingPage';

const F = copy.founderLanding;

export const metadata: Metadata = {
    title: F.metaTitle,
    description: F.metaDescription,
};

export default function FoundersPage() {
    return <FounderLandingPage />;
}
