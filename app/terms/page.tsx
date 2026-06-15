import type { Metadata } from 'next';
import { LegalDocumentPage } from '@/components/legal/LegalDocumentPage';
import { termsOfService } from '@/lib/legal';
import { appUrl } from '@/lib/url';

export const metadata: Metadata = {
    title: 'Terms of Service — Magic Secretary',
    description: termsOfService.description,
    alternates: {
        canonical: appUrl('/terms'),
    },
};

export default function TermsPage() {
    return (
        <LegalDocumentPage
            document={termsOfService}
            peer={{ href: '/privacy', label: 'Privacy Policy' }}
        />
    );
}
